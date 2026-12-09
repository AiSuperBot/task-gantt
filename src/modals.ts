// confirm dialog for destructive actions, shared by the view and the settings tab; it lives in its
// own module because importing it from view.ts would cycle back through main.ts into settings.ts
import { App, Component, FuzzySuggestModal, MarkdownRenderer, Modal, Notice, Platform, ToggleComponent } from "obsidian";
import { t as tr } from "./i18n";
import type { Health } from "./report";

export interface ConfirmOpts {
  title: string;
  body: string;
  sub?: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
}
export class ConfirmModal extends Modal {
  constructor(app: App, private opts: ConfirmOpts) {
    super(app);
  }
  onOpen(): void {
    this.titleEl.setText(this.opts.title);
    this.contentEl.createEl("p", { text: this.opts.body });
    if (this.opts.sub) this.contentEl.createEl("p", { cls: "ogantt-confirm-sub", text: this.opts.sub });
    const btns = this.contentEl.createDiv({ cls: "ogantt-confirm-btns" });
    const cancel = btns.createEl("button", { text: this.opts.cancelText });
    cancel.onclick = () => this.close();
    const ok = btns.createEl("button", { cls: "mod-warning", text: this.opts.confirmText });
    ok.onclick = () => {
      this.close();
      this.opts.onConfirm();
    };
    window.setTimeout(() => ok.focus(), 0); // Enter confirms
  }
  onClose(): void {
    this.contentEl.empty();
  }
}

// a dialog that asks for one of several buttons; closing without choosing (Esc, ×, outside click) calls onDismiss
export interface ChoiceOpts {
  title: string;
  body: string;
  sub?: string;
  choices: { text: string; cta?: boolean; onPick: () => void }[];
  onDismiss: () => void;
}
export class ChoiceModal extends Modal {
  private picked = false;
  constructor(app: App, private opts: ChoiceOpts) {
    super(app);
  }
  onOpen(): void {
    this.titleEl.setText(this.opts.title);
    this.contentEl.createEl("p", { text: this.opts.body });
    if (this.opts.sub) this.contentEl.createEl("p", { cls: "ogantt-confirm-sub", text: this.opts.sub });
    const btns = this.contentEl.createDiv({ cls: "ogantt-confirm-btns" });
    for (const c of this.opts.choices) {
      const b = btns.createEl("button", { cls: c.cta ? "mod-cta" : "", text: c.text });
      b.onclick = () => {
        this.picked = true;
        this.close();
        c.onPick();
      };
      if (c.cta) window.setTimeout(() => b.focus(), 0); // Enter picks the main choice
    }
  }
  onClose(): void {
    this.contentEl.empty();
    if (!this.picked) this.opts.onDismiss();
  }
}

// the three health words a leader picks from
export type { Health } from "./report";
export const HEALTH_LABEL = { onTrack: "healthOnTrack", atRisk: "healthAtRisk", offTrack: "healthOffTrack" } as const;

export type ReportFormat = "markdown" | "confluence";
// what the leader writes: the health (picked by hand, never by the tool), a headline, what they need from the manager (a line each), and
// whether to add what changed since the last report
export interface ReportInput {
  health: Health | "";
  headline: string;
  asks: string[];
  changes: boolean;
}
export interface ReportSetup {
  build: (input: ReportInput, format: ReportFormat) => string;
  since?: string; // the last report's day in words; without one the changes switch waits for the next report
  saveTo?: string; // the folder Save writes to (team lead tools)
  attention?: number; // how many tasks the report lists as needing attention (the evidence beside the health picked)
  sent: (input: ReportInput, saved: boolean) => Promise<void>; // the report went out: remember it for the next comparison (and write the note)
}
const PREFS_KEY = "task-gantt-report-prefs"; // the switch and the format, as this computer last left them

// the status report: compose on the left (health, headline, what I need), the report exactly as the manager will read it on the right, with
// the switch that adds what changed since the last report on the preview it changes. Below, one choice of form (Markdown for notes and
// mail, Confluence wiki markup for a page) and the actions: Copy, and Save to a folder when the team lead tools have one. Ctrl/Cmd+Enter copies
export class ReportModal extends Modal {
  private shown: Component | null = null; // the preview's render, unloaded before the next one
  constructor(app: App, private setup: ReportSetup) {
    super(app);
  }
  onOpen(): void {
    const s = tr();
    const o = this.setup;
    const prefs = (this.app.loadLocalStorage(PREFS_KEY) as { changes?: boolean; format?: ReportFormat } | null) ?? {};
    let format: ReportFormat = prefs.format === "confluence" ? "confluence" : "markdown";
    let changes = !!o.since && prefs.changes !== false;
    const keep = () => this.app.saveLocalStorage(PREFS_KEY, { changes: o.since ? changes : prefs.changes, format });
    this.modalEl.addClass("ogantt-report-modal");
    this.titleEl.setText(s.reportTitle);
    const grid = this.contentEl.createDiv({ cls: "ogantt-report" });
    const form = grid.createDiv({ cls: "ogantt-report-form" });
    const side = grid.createDiv({ cls: "ogantt-report-side" });
    let health: Health | "" = "";
    const field = (label: string, hint: string, rows: number) => {
      const id = `ogantt-report-${label.length}-${rows}-${Math.random().toString(36).slice(2, 7)}`;
      form.createEl("label", { cls: "ogantt-report-label", text: label, attr: { for: id } });
      form.createDiv({ cls: "ogantt-report-hint", text: hint });
      return form.createEl("textarea", { cls: "ogantt-report-text", attr: { id, rows: String(rows), dir: "auto" } });
    };
    form.createDiv({ cls: "ogantt-report-label", text: s.reportHealth, attr: { id: "ogantt-report-health" } });
    const options = form.createDiv({ cls: "ogantt-report-health", attr: { role: "group", "aria-labelledby": "ogantt-report-health" } });
    const meaning = form.createDiv({ cls: "ogantt-report-hint ogantt-report-meaning", attr: { "aria-hidden": "true" } });
    const headline = field(s.reportHeadline, s.reportHeadlineHint, 3);
    const asks = field(s.reportAsks, s.reportAsksHint, 3);
    const read = (): ReportInput => ({
      health,
      headline: headline.value.trim(),
      asks: asks.value.split(/\r?\n/).map((l) => l.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, "")).filter(Boolean),
      changes,
    });
    // the preview's bar: what the preview is, and the switch that adds what changed (it lives on what it changes)
    const bar = side.createDiv({ cls: "ogantt-report-bar" });
    bar.createSpan({ cls: "ogantt-report-caption", text: s.reportPreview });
    const sw = bar.createDiv({ cls: "ogantt-report-switch" + (o.since ? "" : " is-waiting"), attr: { title: o.since ? s.reportChangesHint : s.reportChangesNone } });
    const swLabel = sw.createSpan({ cls: "ogantt-report-switch-text", text: o.since ? s.reportChanges(o.since) : s.reportChangesNone });
    const toggle = new ToggleComponent(sw).setValue(changes).setDisabled(!o.since).onChange((v) => {
      changes = v;
      keep();
      render();
    });
    toggle.toggleEl.setAttr("aria-label", swLabel.getText());
    const preview = side.createDiv({ cls: "ogantt-report-preview markdown-rendered" });
    // the folded list opens and closes here as it does in a note (Obsidian wires that only in its own views), and stays so while typing
    let unfolded = false;
    const fold = () => preview.querySelectorAll<HTMLElement>(".callout.is-collapsible").forEach((c) => {
      c.toggleClass("is-collapsed", !unfolded);
      c.querySelector(".callout-fold")?.toggleClass("is-collapsed", !unfolded);
      const body = c.querySelector<HTMLElement>(":scope > .callout-content");
      if (body) body.style.display = unfolded ? "" : "none";
    });
    preview.addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest(".callout.is-collapsible > .callout-title")) return;
      unfolded = !unfolded;
      fold();
    });
    // each change is drawn aside and swapped in whole, so the preview never blinks or loses its place while typing
    let drawn = 0;
    const render = () => {
      const n = ++drawn;
      const next = new Component();
      next.load();
      const sheet = createDiv();
      void MarkdownRenderer.render(this.app, o.build(read(), "markdown"), sheet, "", next).then(() => {
        if (n !== drawn || !preview.isConnected) return next.unload(); // a newer one is on its way, or the dialog closed
        this.shown?.unload();
        this.shown = next;
        preview.replaceChildren(...Array.from(sheet.childNodes));
        fold();
      });
    };
    // the three health words side by side; what one means shows under them (the one pointed at, else the one picked)
    const words: [Health, string, string][] = [["onTrack", s.healthOnTrack, s.healthOnTrackDesc], ["atRisk", s.healthAtRisk, s.healthAtRiskDesc], ["offTrack", s.healthOffTrack, s.healthOffTrackDesc]];
    // On track picked while tasks need attention: the line asks for the reason instead (status reports lean optimistic; a reason beside
    // the evidence is what makes the health believed). It is said aloud too, as the meanings are on their buttons already
    const say = (key: Health | "", picked = false) => {
      const nudge = picked && key === "onTrack" && !!o.attention;
      meaning.setText(nudge ? s.reportOptimism(o.attention!) : words.find(([k]) => k === key)?.[2] ?? s.reportHealthHint);
      meaning.toggleClass("is-nudge", nudge);
      meaning.setAttr("aria-hidden", String(!nudge));
      meaning.setAttr("role", nudge ? "status" : null);
    };
    for (const [key, label, desc] of words) {
      const b = options.createEl("button", { cls: `ogantt-health is-${key}`, attr: { "aria-pressed": "false", "aria-description": desc } });
      b.createSpan({ cls: "ogantt-health-dot", attr: { "aria-hidden": "true" } });
      b.createSpan({ cls: "ogantt-health-name", text: label });
      b.onmouseenter = b.onfocus = () => say(key);
      b.onmouseleave = b.onblur = () => say(health, true);
      b.onclick = () => {
        health = health === key ? "" : key;
        options.querySelectorAll(".ogantt-health").forEach((x, i) => x.setAttr("aria-pressed", String(words[i][0] === health)));
        render();
      };
    }
    say("");
    let typing = 0;
    for (const el of [headline, asks]) el.addEventListener("input", () => {
      window.clearTimeout(typing);
      typing = window.setTimeout(render, 150);
    });
    // the footer: the form (one choice, remembered), how to paste it into Confluence, then the actions
    const foot = this.contentEl.createDiv({ cls: "ogantt-report-foot" });
    const as = foot.createDiv({ cls: "ogantt-report-as" });
    as.createSpan({ cls: "ogantt-report-as-label", text: s.reportCopyAs, attr: { id: "ogantt-report-as" } });
    const seg = as.createDiv({ cls: "ogantt-seg", attr: { role: "radiogroup", "aria-labelledby": "ogantt-report-as" } });
    const how = foot.createDiv({ cls: "ogantt-report-how", text: s.reportConfluenceHow });
    const paint = () => {
      seg.querySelectorAll<HTMLElement>("button").forEach((b) => {
        const on = b.dataset.format === format;
        b.toggleClass("is-active", on);
        b.setAttr("aria-checked", String(on));
      });
      how.toggleClass("is-shown", format === "confluence");
    };
    for (const [f, label] of [["markdown", s.reportMarkdown], ["confluence", s.reportConfluence]] as const) {
      const b = seg.createEl("button", { text: label, attr: { role: "radio", "data-format": f } });
      b.onclick = () => {
        format = f;
        keep();
        paint();
      };
    }
    const actions = foot.createDiv({ cls: "ogantt-report-actions" });
    const send = async (save: boolean) => {
      const input = read();
      try {
        if (!save) await this.contentEl.win.navigator.clipboard.writeText(o.build(input, format));
        await o.sent(input, save);
        if (!save) new Notice(format === "confluence" ? s.reportCopiedConfluence : s.reportCopied);
        this.close();
      } catch (e) {
        new Notice(String(e)); // never fail silently
      }
    };
    if (o.saveTo) {
      const save = actions.createEl("button", { text: s.reportSave(o.saveTo.split("/").pop()!), attr: { title: o.saveTo } });
      save.onclick = () => void send(true);
    }
    // the main action, with its shortcut beside it
    const copy = actions.createEl("button", { cls: "mod-cta ogantt-report-copy", attr: { "aria-keyshortcuts": Platform.isMacOS ? "Meta+Enter" : "Control+Enter" } });
    copy.createSpan({ text: s.reportCopy });
    copy.createSpan({ cls: "ogantt-kbd", text: Platform.isMacOS ? "⌘↵" : "Ctrl ↵", attr: { "aria-hidden": "true" } });
    copy.onclick = () => void send(false);
    this.scope.register(["Mod"], "Enter", () => {
      void send(false);
      return false;
    });
    paint();
    render();
    window.setTimeout(() => headline.focus(), 0);
  }
  onClose(): void {
    this.shown?.unload();
    this.contentEl.empty();
  }
}

// a small picker over a fixed list (tags, tasks, folders), so names never have to be typed by hand; Obsidian's fuzzy search ranks
// the matches and highlights the matched letters ("dsgn rev" finds "Design review")
export class PickModal<T> extends FuzzySuggestModal<T> {
  constructor(app: App, private choices: T[], private label: (item: T) => string, placeholder: string, private onPick: (item: T) => void) {
    super(app);
    this.setPlaceholder(placeholder);
  }
  getItems(): T[] {
    return this.choices;
  }
  getItemText(item: T): string {
    return this.label(item);
  }
  onChooseItem(item: T): void {
    this.onPick(item);
  }
}
