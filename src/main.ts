import { Notice, Plugin, WorkspaceLeaf, TFolder, TFile, Menu, TAbstractFile, normalizePath } from "obsidian";
import { GanttSettings, DEFAULT_SETTINGS, GanttSettingTab, folderPath, isLead } from "./settings";
import { GanttView, RENAMES_KEY, SEEN_KEY, SHOTS_KEY } from "./view";
import { moveShots, readShots } from "./report";
import { addRename, readRenames } from "./actual";
import { VIEW_TYPE_GANTT, GanttViewState, STATUS_GROUPS } from "./types";
import { t } from "./i18n";
import { collectTasks, inferStatusGroup, movePaths } from "./model";
import { keepAutoFired, migrateAutoFired, migrateWeekend, moveAutoFired } from "./schedule";
import { checkNotifications } from "./notify";
import { usePopoverKeys } from "./popover";
import { migrateRenamedPath, schedulePush, syncGcal } from "./gcal/sync";
import { isConnected } from "./gcal/auth";
import { migrateLegacySecrets } from "./gcal/secrets";
import { boardData, factsText } from "./ai";
import { saveFacts, validFactsPath } from "./fact-file";
import { todayIndex } from "./timeline";
import { AiView, VIEW_TYPE_AI } from "./ai-view";
import { settleKanbanSaves } from "./kanban-steps";

export default class GanttPlugin extends Plugin {
  settings!: GanttSettings;
  // the settings tab, held so a table-side color edit can refresh it while it's open
  settingTab?: GanttSettingTab;
  private lastNotifyCheck = 0; // last notification check (epoch ms)
  private lastGcalPull = 0; // last Google Calendar pull (epoch ms)
  private recentBoard: GanttView | null = null; // the board used last (the plan assistant talks about it)

  async onload(): Promise<void> {
    await this.loadSettings();
    usePopoverKeys(this.app); // popovers take Esc before, say, the settings window

    this.registerView(VIEW_TYPE_GANTT, (leaf) => new GanttView(leaf, this));
    this.registerView(VIEW_TYPE_AI, (leaf) => new AiView(leaf, this));
    // a tick or drag on a Kanban board finishes a step as one action (moved to Done, or back): only a task's board, under the default
    // folder (where automatic status looks too) or with a status of its own, so a reading list elsewhere keeps Kanban's own behaviour; and
    // never a read-only room's
    const rooms = () => (this.app as unknown as { plugins?: { plugins?: Record<string, { canWrite?: (path: string) => boolean | null }> } }).plugins?.plugins?.["vault-rooms"];
    const mine = (path: string) => {
      const root = folderPath(this.settings.rootFolder ?? "");
      return !root || path.startsWith(root + "/") || this.app.metadataCache.getCache(path)?.frontmatter?.[this.settings.keys.status] != null;
    };
    const kanban = settleKanbanSaves(this.app, () => this.settings, (path) => mine(path) && rooms()?.canWrite?.(path) !== false);
    this.register(kanban.unwrap);
    // a board opened just now gets its Kanban state a moment after the event, so look again shortly after
    const wrapSoon = () => {
      kanban.wrap();
      window.setTimeout(kanban.wrap, 300);
    };
    this.app.workspace.onLayoutReady(wrapSoon);
    this.registerEvent(this.app.workspace.on("layout-change", wrapSoon));
    this.registerEvent(this.app.workspace.on("file-open", wrapSoon));
    this.registerEvent(this.app.workspace.on("active-leaf-change", (leaf) => {
      if (leaf?.view instanceof GanttView) { this.recentBoard = leaf.view; this.scheduleFacts(); }
    }));
    // the plan assistant is a team lead tool: listed only where they are on
    this.addCommand({ id: "open-ai", name: t().aiOpen, checkCallback: (checking) => {
      if (!isLead(this.app)) return false;
      if (!checking) void this.openAi();
      return true;
    } });
    // Page preview for links in the body and assignee
    this.registerHoverLinkSource(VIEW_TYPE_GANTT, { display: "Task Gantt", defaultMod: true });

    // ribbon opens the focused folder
    this.addRibbonIcon("gantt-chart", t().ribbonOpen, () => {
      void this.activateView(this.currentFolder());
    });

    this.addCommand({
      id: "open-gantt",
      name: t().commandOpen,
      callback: () => void this.activateView(this.currentFolder()),
    });

    // commands for the board in front (only while one is): export as PNG, and reload (moved from the toolbar to the "⋯" menu, so it can take a hotkey too);
    // the team lead tools' commands only where they are on
    const boardCommand = (id: string, name: string, run: (view: GanttView) => void, lead = false) => this.addCommand({ id, name, checkCallback: (checking) => {
      const view = this.app.workspace.getActiveViewOfType(GanttView);
      if (!view || (lead && !isLead(this.app))) return false;
      if (!checking) run(view);
      return true;
    } });
    boardCommand("status-report", `${t().reportTitle}…`, (view) => view.openReport(), true);
    boardCommand("export-plan-actual", "Export plan vs actual (PPTX)…", view => void view.exportActual(), true);
    boardCommand("export-work-plan", t().workPlanExport, (view) => view.exportWorkPlan(), true);
    boardCommand("export-png", t().exportPng, (view) => void view.exportPng());
    boardCommand("reload-board", t().reloadAria, (view) => void view.refresh());

    // folder context menu
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu: Menu, file: TAbstractFile) => {
        if (file instanceof TFolder) {
          menu.addItem((item) =>
            item
              .setTitle(t().menuOpen)
              .setIcon("gantt-chart")
              .onClick(() => void this.activateView(file.path))
          );
        }
      })
    );

    // kept so table-side color edits can refresh it
    this.settingTab = new GanttSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);

    this.addCommand({
      id: "gcal-sync-now",
      name: `${t().setGcalHeading}: ${t().setGcalSyncNow}`,
      callback: () => void syncGcal(this, { pull: true }),
    });

    // debounce local edits into a push (scope and diffing are handled by the sync engine)
    // (the board facts only for a note of the board they describe)
    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        if (file.extension !== "md") return;
        schedulePush(this);
        if (this.lastBoard()?.covers(file.path)) this.scheduleFacts();
      })
    );
    // renames re-key the sync state; a folder rename carries its boards' view setup along, and collapsed parent tasks follow on closed boards too
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        const board = this.lastBoard();
        if (board?.covers(file.path) || board?.covers(oldPath)) this.scheduleFacts();
        if (file instanceof TFile) migrateRenamedPath(this, oldPath, file.path);
        if (file instanceof TFile || file instanceof TFolder) this.moveBoards(oldPath, file.path);
        // kept where the team lead compares plans: a plan saved before a rename still finds the task (this computer only)
        if (isLead(this.app) && (file instanceof TFolder || (file instanceof TFile && file.extension === "md"))) {
          const renames = readRenames(this.app.loadLocalStorage(RENAMES_KEY));
          const next = addRename(renames, oldPath, file.path, new Date().toISOString());
          if (next !== renames) this.app.saveLocalStorage(RENAMES_KEY, next);
        }
      })
    );
    // deletions schedule the orphan cleanup
    this.registerEvent(
      this.app.vault.on("delete", (file) => { schedulePush(this); if (this.lastBoard()?.covers(file.path)) this.scheduleFacts(); })
    );

    // notification scheduler: every minute, send triggers that arrived since the last check.
    // triggers missed while Obsidian was closed are skipped (no burst on startup).
    this.app.workspace.onLayoutReady(() => {
      if (!isLead(this.app)) this.app.workspace.detachLeavesOfType(VIEW_TYPE_AI); // an assistant left open before the tools were off
      this.lastNotifyCheck = Date.now();
      let lastDay = todayIndex(new Date(),this.settings.tz);
      this.scheduleFacts();
      this.registerInterval(
        window.setInterval(() => {
          const now = Date.now();
          const day = todayIndex(new Date(now),this.settings.tz);
          if (day !== lastDay) { lastDay = day; this.scheduleFacts(); }
          // after a sleep, alerts older than two minutes aren't sent in a burst
          const from = Math.max(this.lastNotifyCheck, now - 120_000);
          this.lastNotifyCheck = now;
          void checkNotifications(this, from, now);
          // Google Calendar: pull at the configured interval, push sweeps every minute (no-op without changes)
          const g = this.settings.gcal;
          if (g.calendarId && isConnected(this)) {
            const pull = g.pullEnabled && now - this.lastGcalPull >= g.pullIntervalMin * 60_000;
            if (pull) this.lastGcalPull = now;
            void syncGcal(this, { pull });
          }
        }, 60_000)
      );
    });
  }

  // re-key the "folder:<path>" board setups of a renamed folder and its subfolders, and let collapsed parent tasks (paths) follow on every board
  private moveBoards(from: string, to: string): void {
    const boards = this.settings.boards;
    let moved = false;
    const under = (path: string) => path === from || path.startsWith(from + "/");
    const shift = (path: string) => (under(path) ? to + path.slice(from.length) : path);
    // "folder:<path>" keys (board setups, folder heading icons) of the renamed folder and its subfolders follow it
    const rekey = (map: Record<string, unknown>) => {
      for (const key of Object.keys(map)) {
        if (!key.startsWith("folder:") || !under(key.slice(7))) continue;
        map[`folder:${shift(key.slice(7))}`] = map[key];
        delete map[key];
        moved = true;
      }
    };
    // the default folder follows too (left on the old name, automatic status silently stops)
    const root = this.settings.rootFolder ?? "";
    if (root && under(root)) {
      this.settings.rootFolder = shift(root);
      moved = true;
    }
    for (const key of Object.keys(boards)) {
      const b = boards[key];
      // the manual order, disabled tasks and opened parents (keyed by path)
      const order = movePaths(b.order ?? [], from, to);
      const disabled = movePaths(b.disabled ?? [], from, to);
      const expanded = movePaths(b.expanded ?? [], from, to);
      if (order.some((k, i) => k !== b.order?.[i]) || disabled.some((k, i) => k !== b.disabled?.[i]) || expanded.some((k, i) => k !== b.expanded?.[i])) {
        boards[key] = { ...b, order, disabled, expanded };
        moved = true;
      }
    }
    rekey(boards);
    rekey(this.settings.icons);
    // automatic-status records (keyed by note path) follow too
    if (moveAutoFired(this.settings.autoStatus.fired, from, to)) moved = true;
    if (moved) void this.saveData(this.settings);
    // the day this computer first saw each task (kept on this computer) follows too, so a rename doesn't start the quiet mark's week again
    const seen = this.app.loadLocalStorage(SEEN_KEY) as Record<string, string> | null;
    if (seen && Object.keys(seen).some(under)) this.app.saveLocalStorage(SEEN_KEY, Object.fromEntries(Object.entries(seen).map(([path, day]) => [shift(path), day])));
    // so do the reports sent from this computer (per board): a renamed task stays the same task to the next report, not dropped and added
    const shots = this.app.loadLocalStorage(SHOTS_KEY) as Record<string, unknown> | null;
    if (!shots) return;
    let changed = false;
    const next: Record<string, unknown> = {};
    for (const [board, list] of Object.entries(shots)) {
      const kept = moveShots(readShots(list), from, to);
      next[board ? shift(board) : board] = kept ?? list;
      changed ||= !!kept || (!!board && under(board));
    }
    if (changed) this.app.saveLocalStorage(SHOTS_KEY, next);
  }

  // after a status is renamed, re-key what is remembered by its name: the heading icon and collapsed headings ("status:<name>");
  // a target already in use is left alone. The caller saves
  renameStatusKeys(from: string, to: string): void {
    const a = `status:${from}`;
    const b = `status:${to}`;
    if (a === b) return;
    const { icons, boards } = this.settings;
    if (icons[a] && !icons[b]) {
      icons[b] = icons[a];
      delete icons[a];
    }
    for (const board of Object.values(boards)) {
      if (board.collapsed?.includes(a) && !board.collapsed.includes(b)) board.collapsed = board.collapsed.map((k) => (k === a ? b : k));
    }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT)) if (leaf.view instanceof GanttView) leaf.view.renameCollapsed(a, b);
  }

  // best-effort current folder
  private currentFolder(): string {
    // folder selected in the file explorer
    const explorer = this.app.workspace.getLeavesOfType("file-explorer")[0];
    const view = explorer?.view as unknown as { tree?: { focusedItem?: { file?: TAbstractFile } } } | undefined;
    const focused = view?.tree?.focusedItem?.file;
    if (focused instanceof TFolder) return focused.path;
    if (focused instanceof TFile && focused.parent) return focused.parent.path;
    // active note's parent folder
    const af = this.app.workspace.getActiveFile();
    if (af?.parent) return af.parent.path;
    // configured default
    return this.settings.rootFolder ?? "";
  }

  // the board the plan assistant talks about: the one used last while it's still open, else any open board
  lastBoard(): GanttView | undefined {
    const open = this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT).map((l) => l.view).filter((v): v is GanttView => v instanceof GanttView);
    return open.find((v) => v === this.recentBoard) ?? open[0];
  }

  // the plan assistant in the right sidebar (brought forward when already open)
  async openAi(): Promise<void> {
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_AI)[0] ?? this.app.workspace.getRightLeaf(false);
    if (!leaf) return;
    await leaf.setViewState({ type: VIEW_TYPE_AI, active: true });
    void this.app.workspace.revealLeaf(leaf);
  }

  // open a folder's board: the tab already showing that folder comes forward, else a new tab opens (other boards stay open)
  async activateView(folderPath: string): Promise<void> {
    const folder = normalizePath(folderPath) === "/" ? "" : normalizePath(folderPath);
    const open = this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT).find((l) => l.getViewState().state?.folder === folder);
    const leaf = open ?? this.app.workspace.getLeaf("tab");
    if (!open) await leaf.setViewState({ type: VIEW_TYPE_GANTT, active: true, state: { folder, filters: [] } satisfies GanttViewState });
    await this.app.workspace.revealLeaf(leaf);
    this.app.workspace.setActiveLeaf(leaf, { focus: true });
  }

  // after a status id change, the open tabs' filters follow it
  renameStatusInTabs(from: string, to: string): void {
    // a tab not shown since startup is loaded first (its filters live in the view)
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT)) void leaf.loadIfDeferred().then(() => { if (leaf.view instanceof GanttView) leaf.view.renameStatusFilter(from, to); });
  }

  // every folder a board is kept for: the default one, those with a saved setup and those open in a tab ("" is the whole vault: only as the
  // default folder or an open tab, not from a setup some whole-vault board left behind, so a status rename doesn't reach every note for it)
  boardFolders(): string[] {
    const open = this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT).map((l) => l.getViewState().state?.folder);
    const saved = Object.keys(this.settings.boards).filter((k) => k.startsWith("folder:") && folderPath(k.slice(7))).map((k) => k.slice(7));
    return [...new Set([this.settings.rootFolder ?? "", ...saved, ...open].filter((f): f is string => typeof f === "string").map(folderPath))];
  }

  async loadSettings(): Promise<void> {
    // loadData() returns any: cast to the saved shape
    const data = (await this.loadData()) as Partial<GanttSettings> | null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data);
    this.settings.keys = Object.assign({}, DEFAULT_SETTINGS.keys, this.settings.keys);
    // statuses are mutated in place by the settings tab, so always clone (an unsaved install would
    // otherwise share the DEFAULT array); pre-2.9.0 data has no group, so infer one from id + label
    // (and a group that isn't one of the four, from a damaged settings file, is inferred the same way)
    this.settings.statuses = (this.settings.statuses ?? []).map((s) => ({
      ...s,
      group: STATUS_GROUPS.includes(s.group) ? s.group : inferStatusGroup(s.id ?? "", s.label ?? ""),
    }));
    // clone so we don't mutate the shared DEFAULT containers
    this.settings.tagColors = (this.settings.tagColors ?? []).map((c) => ({ ...c }));
    this.settings.folderColors = (this.settings.folderColors ?? []).map((c) => ({ ...c }));
    this.settings.assigneeColors = (this.settings.assigneeColors ?? []).map((c) => ({ ...c }));
    this.settings.icons = { ...(this.settings.icons ?? {}) };
    this.settings.boards = { ...(this.settings.boards ?? {}) };
    this.settings.columnWidths = { ...(this.settings.columnWidths ?? {}) };
    this.settings.columnOrder = [...(this.settings.columnOrder ?? [])];
    this.settings.autoStatus = Object.assign({}, DEFAULT_SETTINGS.autoStatus, this.settings.autoStatus);
    this.settings.autoStatus.notStarted = [...(this.settings.autoStatus.notStarted ?? [])];
    // records up to 2.15 (and 2.14's undone) carry over as pins, "leave alone while these dates stand", so an upgrade never rewrites a hand-set status
    const legacy = this.settings.autoStatus as { undone?: unknown };
    this.settings.autoStatus.fired = migrateAutoFired(this.settings.autoStatus.fired, legacy.undone);
    delete legacy.undone;
    this.settings.customFields = (this.settings.customFields ?? []).map((f) => ({ ...f }));
    this.settings.filters = structuredClone(this.settings.filters ?? []);
    this.settings.filterPresets = structuredClone(this.settings.filterPresets ?? []);
    this.settings.nonWorkingDays = migrateWeekend([...(this.settings.nonWorkingDays ?? DEFAULT_SETTINGS.nonWorkingDays)], this.settings.weekendMigrated);
    this.settings.weekendMigrated = true;
    // the old default date format moves once to the glance format; a format picked afterwards stays
    if (!this.settings.dateFormatMigrated && this.settings.dateFormat === "YYYY/MM/DD") this.settings.dateFormat = "ddd D MMM";
    this.settings.dateFormatMigrated = true;
    this.settings.ai = Object.assign({}, DEFAULT_SETTINGS.ai, this.settings.ai);
    // merge notify settings with defaults and clone containers
    this.settings.notify = Object.assign({}, DEFAULT_SETTINGS.notify, this.settings.notify);
    this.settings.notify.leads = [...(this.settings.notify.leads ?? [])];
    this.settings.notify.sent = { ...(this.settings.notify.sent ?? {}) };
    // merge Google Calendar settings with defaults and clone containers
    this.settings.gcal = Object.assign({}, DEFAULT_SETTINGS.gcal, this.settings.gcal);
    const st: typeof this.settings.gcal.state = {};
    for (const [p, v] of Object.entries(this.settings.gcal.state ?? {})) st[p] = { ...v };
    this.settings.gcal.state = st;
    // move secrets older versions left in plain text into SecretStorage and scrub data.json (issue #6)
    if (migrateLegacySecrets(this)) await this.saveData(this.settings);
  }

  // save appearance-only settings (colours, statuses, icons, column widths) and redraw every open board and the settings tab, without re-reading tasks
  async saveLook(): Promise<void> {
    this.scheduleFacts();
    await this.saveData(this.settings);
    this.settingTab?.refreshIfOpen();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT)) if (leaf.view instanceof GanttView) leaf.view.rerender();
  }

  // the team lead tools were switched on this computer: every open board reloads, reading what the change needs, the facts file follows, and
  // the plan assistant closes when they are off
  redrawBoards(): void {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT)) if (leaf.view instanceof GanttView) void leaf.view.refresh();
    this.scheduleFacts();
    if (!isLead(this.app)) this.app.workspace.detachLeavesOfType(VIEW_TYPE_AI);
  }

  // settings changed on another device (sync): reload them into open boards and the settings tab, so this window's old copy never overwrites them
  async onExternalSettingsChange(): Promise<void> {
    await this.loadSettings();
    this.scheduleFacts();
    this.settingTab?.refreshIfOpen();
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT)) if (leaf.view instanceof GanttView) leaf.view.reloadBoard();
  }

  // save and reload the boards; automatic status runs once after the save (waiting while typing goes on), not once per board
  async saveSettings(): Promise<void> {
    this.scheduleFacts();
    await this.saveData(this.settings);
    this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT).forEach((leaf: WorkspaceLeaf) => {
      const v = leaf.view;
      if (v instanceof GanttView) void v.refresh();
    });
    if (this.autoTimer != null) window.clearTimeout(this.autoTimer);
    this.autoTimer = window.setTimeout(() => {
      this.autoTimer = null;
      this.requestAutoStatus();
    }, 1000);
  }

  private factsTimer?: number;
  private factsBusy = false;
  private factsRevision = 0;
  private factsWarned = new Set<string>(); // facts files whose failure was said already
  private disposed = false;
  scheduleFacts(): void {
    this.factsRevision++;
    window.clearTimeout(this.factsTimer);
    // a team lead tool: a facts path in a settings file copied to the team writes nothing there
    if (!this.disposed && this.settings.aiDataFile && isLead(this.app)) this.factsTimer = window.setTimeout(() => void this.writeFacts(), 3000);
  }
  private async writeFacts(): Promise<void> {
    if (this.factsBusy || this.disposed) return;
    const rev = this.factsRevision, path = this.settings.aiDataFile, view = this.lastBoard();
    if (!view || !validFactsPath(path)) return;
    this.factsBusy = true;
    try {
      if (!(await view.fresh())) return; // not loaded yet: it would write an empty board (its load asks again)
      const text = factsText(await boardData({...view.aiBoard(),hebrew:true}));
      if (!this.disposed && rev === this.factsRevision && view === this.lastBoard()) await saveFacts(this.app.vault,path,text);
    } catch (error) {
      console.error("Task Gantt: could not save board facts", error);
      // said once per file: the facts are written again after every change, and a notice each time would follow every pause in typing
      if (!this.factsWarned.has(path)) new Notice("Task Gantt could not write the board facts file.");
      this.factsWarned.add(path);
    }
    finally { this.factsBusy = false; if (!this.disposed && rev !== this.factsRevision) this.scheduleFacts(); }
  }

  onunload(): void {
    this.disposed = true;
    window.clearTimeout(this.factsTimer);
    if (this.autoTimer != null) window.clearTimeout(this.autoTimer);
    this.autoTimer = null;
  }

  // ── automatic status by date: one run over everything under the default folder (the whole vault when unset), requested when a board opens, the day
  // changes or settings are saved; a request during a run makes it run once more afterwards. It waits until no board is writing, undoing or dragging.
  // The writes and their undo go into the front board's history
  private autoRun: Promise<void> | null = null;
  private autoAgain = false;
  private autoTimer: number | null = null;
  requestAutoStatus(): void {
    if (!this.settings.autoStatus.enabled) return;
    if (this.autoRun) {
      this.autoAgain = true;
      return;
    }
    this.autoRun = this.autoStatusRuns().finally(() => (this.autoRun = null));
  }

  private async autoStatusRuns(): Promise<void> {
    do {
      this.autoAgain = false;
      const views = () => this.app.workspace.getLeavesOfType(VIEW_TYPE_GANTT).map((l) => l.view).filter((v): v is GanttView => v instanceof GanttView);
      while (views().some((v) => v.isBusy())) await new Promise((r) => window.setTimeout(r, 300));
      const view = this.app.workspace.getActiveViewOfType(GanttView) ?? views()[0];
      if (!view || !this.settings.autoStatus.enabled) return;
      const tasks = collectTasks(this.app, { ...this.settings, recurse: true }, this.settings.rootFolder ?? "");
      // fired records are dropped only once their note is gone
      const a = this.settings.autoStatus;
      const before = JSON.stringify(a.fired);
      a.fired = keepAutoFired(a.fired, (p) => this.app.vault.getAbstractFileByPath(p) instanceof TFile);
      // tasks disabled on any board are left out
      const off = new Set(Object.values(this.settings.boards).flatMap((b) => b.disabled ?? []));
      const wrote = await view.applyAutoStatus(tasks.filter((t) => !off.has(t.path)));
      if (wrote.size || JSON.stringify(a.fired) !== before) await this.saveData(this.settings);
      // every open board updates its in-memory statuses and redraws
      if (wrote.size) for (const v of views()) v.takeStatuses(wrote);
    } while (this.autoAgain);
  }
}
