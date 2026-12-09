// The status report for a manager, the pure part: what changed since the last report sent from this computer, and the report written two
// ways, Markdown (a note, a mail) and Confluence wiki markup (pasted with Insert → Markup, Ctrl+Shift+D). The view gathers the board's
// facts into a ReportDoc; nothing here reads the vault
import type { StatusGroup } from "./types";
import { pairUp } from "./actual";
import { dayIndex } from "./timeline";
import { workdaysBetween, type WorkCalendar } from "./schedule";

export type Health = "onTrack" | "atRisk" | "offTrack";

// a task as a report saw it: enough to say later what changed
export interface ShotTask {
  path: string;
  name: string;
  project: string;
  people: string[];
  group: StatusGroup; // its status group then
  end?: string; // its due date then (YYYY-MM-DD)
  done?: string; // the day it was finished, when known
  problems: string[]; // what needed attention then: blocked, overdue, urgent
}
// a report as sent (copied or saved): its day, the health picked and the board's tasks
export interface ReportShot {
  day: string;
  health?: Health;
  tasks: ShotTask[];
}

const DAY = /^\d{4}-\d\d-\d\d$/;
const GROUPS: string[] = ["active", "completed", "deferred", "cancelled"];
const HEALTHS: string[] = ["onTrack", "atRisk", "offTrack"];
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");

// the reports kept on this computer, checked on the way in (they come from local storage): anything malformed is left out
export function readShots(v: unknown): ReportShot[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((s): ReportShot[] => {
    if (!s || typeof s.day !== "string" || !DAY.test(s.day) || !Array.isArray(s.tasks)) return [];
    const tasks = (s.tasks as ShotTask[]).filter((t) => t && typeof t.path === "string" && typeof t.name === "string" && typeof t.project === "string" &&
      strings(t.people) && GROUPS.includes(t.group) && [t.end, t.done].every((d) => d === undefined || (typeof d === "string" && DAY.test(d))) && strings(t.problems));
    return [{ day: s.day, health: HEALTHS.includes(s.health) ? s.health : undefined, tasks }];
  });
}

// the report a new one compares with: the newest sent before today, so a second copy today (after an edit) still compares with that one
export function lastShot(shots: ReportShot[], today: string): ReportShot | undefined {
  return shots.filter((s) => s.day < today).sort((a, b) => b.day.localeCompare(a.day))[0];
}

// what to keep once `shot` is sent: it and the one it compared with (another send the same day replaces it)
export function keepShots(shots: ReportShot[], shot: ReportShot): ReportShot[] {
  const before = lastShot(shots, shot.day);
  return before ? [before, shot] : [shot];
}

// one change worth a manager's attention, each task once, strongest first: a new problem, a problem solved, a moved due date, new work.
// A due date that moved is kept on any of them (from, to and the move in workdays, later positive), so a problem can say it moved too
export interface Change {
  path: string;
  kind: "problem" | "solved" | "moved" | "added";
  was?: string[]; // solved: what it needed then
  from?: string;
  to?: string;
  shift?: number;
}
export interface Changes {
  since: string; // the earlier report's day
  health?: Health; // that report's health, when it differs from this one's
  done: string[]; // finished since (open then, or new and already finished)
  list: Change[]; // new problems, solved, moved, added, in that order
  dropped: { name: string; people: string[]; cancelled: boolean }[]; // open then, now cancelled or gone from the board
}

const open = (g: StatusGroup) => g === "active" || g === "deferred";
const shift = (from: string, to: string, cal: WorkCalendar) => {
  const [a, b] = [dayIndex(from), dayIndex(to)];
  return b > a ? workdaysBetween(a + 1, b, cal) : -workdaysBetween(b + 1, a, cal);
};

// what changed between two reports. Tasks are paired as plan vs actual pairs them (path, then name in its project, then a unique name),
// so a task moved to another folder is the same task; a renamed and moved one reads as dropped plus added
export function diffShots(before: ReportShot, now: ReportShot, cal: WorkCalendar): Changes {
  const pairs = pairUp(before.tasks, now.tasks);
  const was = new Map([...pairs].map(([a, b]) => [b, a] as const));
  const done: string[] = [];
  const by: Record<Change["kind"], Change[]> = { problem: [], solved: [], moved: [], added: [] };
  for (const t of now.tasks) {
    const p = was.get(t);
    if (t.group === "completed") {
      // open then and finished now; or new since, unless it was finished before that report (old work moved onto the board)
      if (p ? p.group !== "completed" : !t.done || t.done >= before.day) done.push(t.path);
      continue;
    }
    if (t.group === "cancelled") continue; // dropped, below
    const move = p && open(p.group) && p.end && t.end && p.end !== t.end ? { from: p.end, to: t.end, shift: shift(p.end, t.end, cal) } : {};
    const had = !!p && open(p.group) && p.problems.length > 0;
    if (t.problems.length && !had) by.problem.push({ path: t.path, kind: "problem", ...move });
    else if (!t.problems.length && had) by.solved.push({ path: t.path, kind: "solved", was: p!.problems, ...move });
    else if ("from" in move) by.moved.push({ path: t.path, kind: "moved", ...move });
    else if (!p) by.added.push({ path: t.path, kind: "added" });
  }
  const dropped = before.tasks.filter((p) => open(p.group)).flatMap((p) => {
    const t = pairs.get(p);
    return !t || t.group === "cancelled" ? [{ name: p.name, people: p.people, cancelled: !!t }] : [];
  });
  return {
    since: before.day,
    health: before.health && now.health && before.health !== now.health ? before.health : undefined,
    done,
    list: [...by.problem, ...by.solved, ...by.moved, ...by.added],
    dropped,
  };
}

// ---- the report as a document, then written out ----

// a line of the report (its words, names already isolated by the view) and an optional word set apart after it ("new")
export interface Line {
  text: string;
  mark?: string;
}
export interface Section {
  title: string;
  lines?: Line[];
  head?: string[]; // a table: its heading row, then one row of cells per line
  rows?: { cells: string[]; mark?: string }[];
}
export interface ReportDoc {
  title: string; // the board and the day
  health?: { kind: Health; label: string };
  headline: string[]; // its lines
  asks?: Section; // what the leader needs from the manager, right after the health
  asksNone?: { title: string; text: string }; // without asks: one line saying so ("What I need from you: nothing this time"), so the reader knows no action is expected
  sprint?: { name: string; line: string };
  changes?: { since: string; counts: string; title?: string; groups: { title: string; lines: Line[] }[] };
  sections: Section[];
}

const CALLOUT: Record<Health, string> = { onTrack: "success", atRisk: "warning", offTrack: "danger" };
const count = (s: Section) => (s.rows ?? s.lines ?? []).length;

// Markdown for Obsidian, and still plain in a mail: the health as a coloured callout, what changed folded under one line of counts
export function reportMarkdown(d: ReportDoc): string {
  const out = [`## ${d.title}`];
  if (d.health) out.push("", `> [!${CALLOUT[d.health.kind]}] ${d.health.label}`, ...d.headline.map((l) => `> ${l}`));
  else if (d.headline.length) out.push("", ...d.headline);
  // a mark is highlighted (Obsidian draws ==text== as a highlighter stroke: what changed stands out where it is)
  const lines = (ls: Line[], quote = "") => ls.map((l) => `${quote}- ${l.text}${l.mark ? ` ==${l.mark}==` : ""}`);
  const section = (s: Section) => {
    if (!count(s)) return;
    out.push("", `### ${s.title} (${count(s)})`);
    if (s.lines) return void out.push(...lines(s.lines));
    const cell = (c: string) => c.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
    out.push(`| ${s.head!.join(" | ")} |`, `| ${s.head!.map(() => "---").join(" | ")} |`,
      ...s.rows!.map((r) => `| ${r.cells.map((c, i) => cell(i === 0 && r.mark ? `${c} ==${r.mark}==` : c)).join(" | ")} |`));
  };
  if (d.asks && count(d.asks)) section(d.asks);
  else if (d.asksNone) out.push("", `**${d.asksNone.title}** ${d.asksNone.text}`);
  if (d.changes) {
    const c = d.changes;
    out.push("", `**${c.since}** ${c.counts}`);
    if (c.title) {
      out.push("", `> [!abstract]- ${c.title}`);
      c.groups.forEach((g, i) => out.push(...(i ? [">"] : []), `> **${g.title}**`, ...lines(g.lines, "> ")));
    }
  }
  if (d.sprint) out.push("", `**${d.sprint.name}**`, d.sprint.line);
  for (const s of d.sections) section(s);
  return out.join("\n") + "\n";
}

// Confluence wiki markup, for a page whose report sits in a macro (a right-to-left one, say): the health as a coloured panel, what changed
// in an Expand macro, the tables as tables. Each text is wrapped in a bidi isolate, so English and Hebrew keep their own direction there,
// and its markup characters are escaped. `wrap` names a macro to wrap the whole report in (empty: pasted inside one by hand)
const PANEL: Record<Health, string> = { onTrack: "tip", atRisk: "note", offTrack: "warning" };
const FSI = String.fromCharCode(0x2068);
const PDI = String.fromCharCode(0x2069);
export function wikiText(s: string): string {
  // a backslash is a line break in wiki markup (\\), so it becomes a look-alike; a hyphen strikes through only at a word's edge
  const t = s.replace(/\\/g, String.fromCharCode(0x29f5)).replace(/[{}[\]|*_+^~!]/g, (c) => "\\" + c)
    .replace(/(^|\s)-(?=\S)|(?<=\S)-(?=\s|$)/g, (m) => m.replace("-", "\\-")).replace(/\s*\r?\n\s*/g, " ");
  return FSI + t + PDI;
}
export const validMacro = (name: string): boolean => /^[A-Za-z][\w-]*$/.test(name);
export function reportWiki(d: ReportDoc, wrap = ""): string {
  const out = [`h2. ${wikiText(d.title)}`];
  const plain = (s: string) => s.replace(/[|{}=\r\n]/g, " "); // a macro parameter keeps no separators
  const status = (word?: string) => (word ? ` {status:title=${plain(word)}}` : "");
  const lines = (ls: Line[]) => ls.map((l) => `* ${wikiText(l.text)}${status(l.mark)}`);
  if (d.health) out.push("", `{${PANEL[d.health.kind]}:title=${plain(d.health.label)}}`, ...d.headline.map(wikiText), `{${PANEL[d.health.kind]}}`);
  else if (d.headline.length) out.push("", ...d.headline.map(wikiText));
  const section = (s: Section) => {
    if (!count(s)) return;
    out.push("", `h3. ${wikiText(`${s.title} (${count(s)})`)}`);
    if (s.lines) return void out.push(...lines(s.lines));
    out.push(`||${s.head!.map(wikiText).join("||")}||`, ...s.rows!.map((r) => `|${r.cells.map((c, i) => wikiText(c) + (i === 0 ? status(r.mark) : "")).join("|")}|`));
  };
  if (d.asks && count(d.asks)) section(d.asks);
  else if (d.asksNone) out.push("", `*${wikiText(d.asksNone.title)}* ${wikiText(d.asksNone.text)}`);
  if (d.changes) {
    const c = d.changes;
    out.push("", `*${wikiText(c.since)}* ${wikiText(c.counts)}`);
    if (c.title) {
      out.push(`{expand:title=${plain(c.title)}}`);
      c.groups.forEach((g, i) => out.push(...(i ? [""] : []), `*${wikiText(g.title)}*`, ...lines(g.lines)));
      out.push("{expand}");
    }
  }
  if (d.sprint) out.push("", `*${wikiText(d.sprint.name)}*`, wikiText(d.sprint.line));
  for (const s of d.sections) section(s);
  const body = out.join("\n");
  return (validMacro(wrap) ? `{${wrap}}\n${body}\n{${wrap}}` : body) + "\n";
}
