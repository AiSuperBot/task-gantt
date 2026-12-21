// confirm dialog for destructive actions, shared by the view and the settings tab; it lives in its
// own module because importing it from view.ts would cycle back through main.ts into settings.ts
import { App, Component, FuzzySuggestModal, MarkdownRenderer, Menu, Modal, Notice, Platform, ToggleComponent, setIcon } from "obsidian";
import { t as tr } from "./i18n";
import { pagePreview, type Health } from "./report";
import type { ReportLang } from "./report-words";

export interface ConfirmOpts {
  title: string;
  body: string;
  sub?: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
}
// a dialog that asks for one of several buttons; closing without choosing (Esc, ×, outside click) calls onDismiss. The main choice (cta),
// or a destructive one (warning, in red), has the focus, so Enter picks it
export interface ChoiceOpts {
  title: string;
  body: string;
  sub?: string;
  choices: { text: string; cta?: boolean; warning?: boolean; onPick: () => void }[];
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
      const b = btns.createEl("button", { cls: c.cta ? "mod-cta" : c.warning ? "mod-warning" : "", text: c.text });
      b.onclick = () => {
        this.picked = true;
        this.close();
        c.onPick();
      };
      if (c.cta || c.warning) window.setTimeout(() => b.focus(), 0); // Enter picks it
    }
  }
  onClose(): void {
    this.contentEl.empty();
    if (!this.picked) this.opts.onDismiss();
  }
}

// confirm dialog for destructive actions: Cancel, and the action in red with the focus (Enter confirms)
export class ConfirmModal extends ChoiceModal {
  constructor(app: App, o: ConfirmOpts) {
    super(app, { ...o, onDismiss: () => {}, choices: [{ text: o.cancelText, onPick: () => {} }, { text: o.confirmText, warning: true, onPick: o.onConfirm }] });
  }
}

// the three health words a leader picks from
export type { Health } from "./report";

export type ReportFormat = "markdown" | "confluence";
// what the leader writes: the health (picked by hand, never by the tool), a headline, what they need from the manager (a line each), whether
// to add what changed since an earlier report and that report's day, and the words the report is written in (the interface stays English)
export interface ReportInput {
  health: Health | "";
  headline: string;
  asks: string[];
  changes: boolean;
  since?: string;
  lang: ReportLang;
}
// the report as it goes out, built once: both forms from the same facts, and `keep` making it the next report's baseline (with the note it
// was saved as), called after each copy or save that worked (the same report each time, so the baseline moves once)
export interface ReportCapture {
  markdown: string;
  confluence: string;
  keep: (note?: string) => void;
}
export interface ReportSetup {
  build: (input: ReportInput) => string; // the preview (Markdown) as it stands
  capture: (input: ReportInput) => ReportCapture;
  earlier: { day: string; label: string }[]; // the reports it can compare with, newest first; without one the changes switch waits for the next
  since?: string; // the day of the one it compares with, until another is picked
  carried?: { texts: string[]; since: string }; // the asks still open from the last report, put in the field, and that report's day
  missing?: string[]; // attention items without a reason yet, each with who to ask
  saveTo?: string; // the folder Save writes to (team lead tools)
  save?: (markdown: string, input: ReportInput) => Promise<string>; // writes the note, gives its path
  open?: (path: string) => void;
  page?: { note: string; fill: (input: ReportInput) => string }; // the team's own Confluence page as wiki markup, and its template note's name
  pageMissing?: string; // the template note the setting names, where it isn't there
  attention?: number; // how many tasks the report lists as needing attention (the evidence beside the health picked)
  suggest?: (input: ReportInput) => Promise<string>; // a headline from the plan assistant's server, when one is set up
}
const PREFS_KEY = "task-gantt-report-prefs"; // the switch, the form and the words, as this computer last left them

// the weekly briefing: compose on the left (health, headline, what I need, with the asks still open from last time already in it), the
// report exactly as the manager will read it on the right, with the switch that adds what changed since the last report on the preview it
// changes. Below, the report's words (English or Hebrew), its form for a copy (Markdown, or Confluence wiki markup) and the actions: Save to
// the reports folder, the main one where the team lead tools have one, and Copy. The first of them captures the report and the form stays
// as captured: every later save, copy or retry sends the same words. Ctrl/Cmd+Enter does the main action
export class ReportModal extends Modal {
  private shown: Component | null = null; // the preview's render, unloaded before the next one
  constructor(app: App, private setup: ReportSetup) {
    super(app);
  }
  onOpen(): void {
    const s = tr();
    const o = this.setup;
    const prefs = (this.app.loadLocalStorage(PREFS_KEY) as { changes?: boolean; format?: ReportFormat; lang?: ReportLang } | null) ?? {};
    let format: ReportFormat = prefs.format === "confluence" ? "confluence" : "markdown";
    let lang: ReportLang = prefs.lang === "he" ? "he" : "en";
    let since = o.since;
    let changes = !!o.since && prefs.changes !== false;
    const keep = () => this.app.saveLocalStorage(PREFS_KEY, { changes: o.since ? changes : prefs.changes, format, lang });
    let captured: ReportCapture | null = null;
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
    // a headline from the same facts, on request only (the plan assistant's server); it lands in the field, to edit like any other words
    let suggestBtn: HTMLButtonElement | null = null;
    if (o.suggest) {
      const row = form.createDiv({ cls: "ogantt-report-suggest" });
      suggestBtn = row.createEl("button", { cls: "ogantt-report-suggest-btn" });
      setIcon(suggestBtn.createSpan({ cls: "ogantt-opt-ico", attr: { "aria-hidden": "true" } }), "sparkles");
      const label = suggestBtn.createSpan({ text: s.reportSuggest });
      const failed = row.createSpan({ cls: "ogantt-report-hint", attr: { role: "status" } });
      const b = suggestBtn;
      b.onclick = async () => {
        b.disabled = true;
        label.setText(s.reportSuggesting);
        failed.setText("");
        try {
          const text = await o.suggest!(read());
          if (captured) return; // the report went out meanwhile, as it was
          headline.value = text;
          render();
        } catch (e) {
          failed.setText(s.reportSuggestFailed(e instanceof Error ? e.message : String(e)));
        } finally {
          b.disabled = !!captured;
          label.setText(s.reportSuggest);
        }
      };
    }
    // the asks: those still open from the last report are in the field already (a line deleted is one answered)
    const asks = field(s.reportAsks, o.carried ? s.reportCarried(o.carried.texts.length, o.carried.since) : s.reportAsksHint, 3);
    if (o.carried) asks.value = o.carried.texts.join("\n");
    // attention items without a reason, named before the report goes out (it isn't held back for them)
    if (o.missing?.length) form.createDiv({ cls: "ogantt-report-missing", text: s.reportMissing(o.missing.join(", ")), attr: { role: "note" } });
    const read = (): ReportInput => ({
      health,
      headline: headline.value.trim(),
      asks: asks.value.split(/\r?\n/).map((l) => l.trim().replace(/^(?:[-*•]|\d+[.)])\s+/, "")).filter(Boolean),
      changes,
      since,
      lang,
    });
    // the preview's bar: what the preview is, and the switch that adds what changed (it lives on what it changes)
    const bar = side.createDiv({ cls: "ogantt-report-bar" });
    const caption = bar.createSpan({ cls: "ogantt-report-caption" });
    const ownPage = () => format === "confluence" && !!o.page; // what is shown, and copied, is the team's own page
    const sw = bar.createDiv({ cls: "ogantt-report-switch" + (o.since ? "" : " is-waiting"), attr: { title: o.since ? s.reportChangesHint : s.reportChangesNone } });
    // with several earlier reports the day is a menu, so one copied by mistake needn't be the one this report compares with
    const sinceBtn = o.earlier.length > 1 ? sw.createEl("button", { cls: "ogantt-report-since", attr: { title: s.reportCompareHint, "aria-haspopup": "menu" } }) : null;
    const swLabel = (sinceBtn ?? sw).createSpan({ cls: "ogantt-report-switch-text" });
    const paintSince = () => {
      swLabel.setText(since ? s.reportChanges(o.earlier.find((e) => e.day === since)!.label) : s.reportChangesNone);
      toggle.toggleEl.setAttr("aria-label", swLabel.getText());
    };
    if (sinceBtn) {
      setIcon(sinceBtn.createSpan({ cls: "ogantt-ins-caret", attr: { "aria-hidden": "true" } }), "chevron-down");
      sinceBtn.onclick = () => {
        const m = new Menu();
        for (const { day, label } of o.earlier) m.addItem((i) => i.setTitle(label).setChecked(day === since).onClick(() => {
          since = day;
          changes = true; // a day picked with the switch off is meant to show
          toggle.setValue(true);
          paintSince();
          keep();
          render();
        }));
        const r = sinceBtn.getBoundingClientRect();
        m.showAtPosition({ x: r.left, y: r.bottom + 4 }, sinceBtn.doc);
      };
    }
    const toggle = new ToggleComponent(sw).setValue(changes).setDisabled(!o.since).onChange((v) => {
      changes = v;
      keep();
      render();
    });
    paintSince();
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
    const render = () => {
      if (!preview.isConnected) return; // the dialog closed meanwhile
      const next = new Component();
      next.load();
      const sheet = createDiv();
      // the report reads in its own language's direction; once captured, the preview is the captured report
      preview.setAttr("dir", lang === "he" ? "rtl" : "ltr");
      const page = ownPage();
      caption.setText(page ? s.reportPreviewPage(o.page!.note) : s.reportPreview);
      const text = page ? pagePreview(captured?.confluence ?? o.page!.fill(read())) : captured?.markdown ?? o.build(read());
      // not waited for: the words are there at once, and it ends only when every picture has loaded or failed, which would hold the page back
      void MarkdownRenderer.render(this.app, text, sheet, "", next);
      this.shown?.unload();
      this.shown = next;
      preview.toggleClass("is-page", page);
      preview.replaceChildren(...Array.from(sheet.childNodes));
      fold();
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
    // the footer: the report's words and its form for a copy (each one choice, remembered), how to paste it into Confluence, then the actions
    const foot = this.contentEl.createDiv({ cls: "ogantt-report-foot" });
    const choice = <T extends string>(label: string, id: string, options: [T, string][], now: () => T, pick: (v: T) => void) => {
      const box = foot.createDiv({ cls: "ogantt-report-as" });
      box.createSpan({ cls: "ogantt-report-as-label", text: label, attr: { id } });
      const seg = box.createDiv({ cls: "ogantt-seg", attr: { role: "radiogroup", "aria-labelledby": id } });
      const paintSeg = () => seg.querySelectorAll<HTMLElement>("button").forEach((b) => {
        const on = b.dataset.value === now();
        b.toggleClass("is-active", on);
        b.setAttr("aria-checked", String(on));
      });
      for (const [value, text] of options) {
        const b = seg.createEl("button", { text, attr: { role: "radio", "data-value": value, ...(value === "he" ? { lang: "he", dir: "rtl" } : {}) } });
        b.onclick = () => {
          pick(value);
          keep();
          paintSeg();
        };
      }
      paintSeg();
      return seg;
    };
    // the words are the report's (the manager's language); a captured report keeps its own
    const langSeg = choice<ReportLang>(s.reportLang, "ogantt-report-lang", [["en", s.reportLangEn], ["he", s.reportLangHe]], () => lang, (v) => {
      lang = v;
      render();
    });
    const how = foot.createDiv({ cls: "ogantt-report-how", text: o.page ? s.reportPageHow : [o.pageMissing && s.reportNoTemplate(o.pageMissing), s.reportConfluenceHow].filter(Boolean).join(" ") });
    choice<ReportFormat>(s.reportCopyAs, "ogantt-report-as", [["markdown", s.reportMarkdown], ["confluence", s.reportConfluence]], () => format, (v) => {
      format = v;
      how.toggleClass("is-shown", format === "confluence");
      paintMain();
      if (o.page) render();
    });
    how.toggleClass("is-shown", format === "confluence");
    const status = foot.createDiv({ cls: "ogantt-report-status", attr: { role: "status" } });
    const actions = foot.createDiv({ cls: "ogantt-report-actions" });
    // once captured, nothing on the left can change the report any more
    const lock = () => {
      for (const el of [headline, asks]) el.disabled = true;
      options.querySelectorAll<HTMLButtonElement>("button").forEach((b) => (b.disabled = true));
      langSeg.querySelectorAll<HTMLButtonElement>("button").forEach((b) => (b.disabled = true));
      toggle.setDisabled(true);
      if (sinceBtn) sinceBtn.disabled = true;
      if (suggestBtn) suggestBtn.disabled = true;
    };
    let saved = false;
    let saving = false; // a second Save while the first still writes (a double click, Ctrl+Enter) would write a second note
    let saveBtn: HTMLButtonElement | null = null;
    const send = async (save: boolean) => {
      if (save && (saving || saved)) return;
      // the first action captures the report; every later one (and a retry after a failure) sends the same
      const first = !captured;
      const c = (captured ??= o.capture(read()));
      if (first) {
        lock();
        render();
      }
      try {
        if (save) {
          saving = true;
          if (saveBtn) saveBtn.disabled = true; // one note per report
          const path = await o.save!(c.markdown, read()).finally(() => (saving = false));
          saved = true;
          c.keep(path);
          status.empty();
          status.appendText(s.reportSentSaved(path) + " ");
          if (o.open) status.createEl("a", { text: s.exportOpen, href: "#" }).onclick = (e) => {
            e.preventDefault();
            o.open!(path);
          };
        } else {
          await this.contentEl.win.navigator.clipboard.writeText(format === "confluence" ? c.confluence : c.markdown);
          c.keep();
          new Notice(format === "confluence" ? s.reportCopiedConfluence : s.reportCopied);
          if (!saved) status.setText(s.reportSentCopied);
        }
        done.removeClass("is-hidden");
      } catch (e) {
        if (save && saveBtn) saveBtn.disabled = false;
        new Notice(String(e)); // never fail silently; the same report is there to try again
      }
    };
    // Save is the main action where there is a reports folder (the manager reads the note there), else Copy is; Copy too while the
    // team's own Confluence page is shown, as a saved note is always the standard report
    const main = () => (saveBtn && !ownPage() ? saveBtn : copy);
    const kbd = createSpan({ cls: "ogantt-kbd", text: Platform.isMacOS ? "⌘↵" : "Ctrl ↵", attr: { "aria-hidden": "true" } });
    const paintMain = () => {
      for (const b of [copy, saveBtn]) {
        b?.toggleClass("mod-cta", b === main());
        b?.setAttr("aria-keyshortcuts", b === main() ? (Platform.isMacOS ? "Meta+Enter" : "Control+Enter") : null);
      }
      main().append(kbd);
    };
    const copy = actions.createEl("button", { cls: "ogantt-report-copy" });
    copy.createSpan({ text: s.reportCopy });
    copy.onclick = () => void send(false);
    if (o.saveTo && o.save) {
      saveBtn = actions.createEl("button", { cls: "ogantt-report-save", attr: { title: o.saveTo } });
      saveBtn.createSpan({ text: s.reportSave(o.saveTo.split("/").pop()!) });
      saveBtn.onclick = () => void send(true);
    }
    paintMain();
    const done = actions.createEl("button", { cls: "ogantt-report-done is-hidden", text: s.reportDone });
    done.onclick = () => this.close();
    this.scope.register(["Mod"], "Enter", () => {
      void send(main() === saveBtn && !saved);
      return false;
    });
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
