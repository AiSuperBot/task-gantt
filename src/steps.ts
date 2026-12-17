// Completing or reopening a step of a Kanban task is one action: a step ticked in an open lane moves to the top of the Done lane, one dragged
// into Done is ticked, one unticked in Done moves to the top of In progress (To do, else the first open lane, without one), one dragged out of
// Done is unticked where it was put. Done is the lane Kanban marks complete ("**Complete**" under its heading), else the lane named like a
// Completed status; a board without one (lanes per phase) keeps plain ticks, and a Cancelled lane is left as it is. A completion on a Done
// lane without the mark adds it, so from then on Kanban ticks and unticks on a drag by itself, also where this version isn't installed.
// Text in, text out. The details panel's own tick goes through stepAction; a save of the Kanban board goes through settleSteps with the board
// as it was and as the person's action left it (a change received from a teammate is never saved there, so it is never done twice)
import type { StatusDef } from "./types";
import { laneStatus, tickLine } from "./model";
import { autoStatusTargets, type AutoStatusConfig } from "./schedule";

const MARK = "**Complete**";
const CARD = /^(?:[-*+]|\d+[.)])\s+(?:\[(.)\]\s+)?(.*)$/;
const DONE_ON = /\s*✅\s*\d{4}-\d{2}-\d{2}/g;

interface Lane { title: string; head: number; mark: number } // lines: the heading's, and the Complete mark's (-1 without)
interface Card { lane: number; from: number; to: number; ticked: boolean; text: string; key: string } // lines [from, to): the card and what is indented under it
interface Board { lines: string[]; eol: string; lanes: Lane[]; cards: Card[] }

// the lanes and cards as Kanban writes them: "## " headings up to the archive (***) or the board's settings, top-level list items as cards.
// `key` is the card as written, its tick and "✅ date" aside, so the same card is found again after it was ticked or moved
function readBoard(text: string): Board {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const lines = text.split(/\r?\n/);
  const lanes: Lane[] = [];
  const cards: Card[] = [];
  let i = lines[0] === "---" ? lines.indexOf("---", 1) + 1 : 0;
  if (i === 0 && lines[0] === "---") return { lines, eol, lanes, cards };
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^\*\*\*\s*$/.test(l) || l.startsWith("%% kanban:settings")) break;
    const h = /^##\s(.*)$/.exec(l);
    if (h) {
      lanes.push({ title: h[1].trim(), head: i, mark: -1 });
      continue;
    }
    const lane = lanes.length - 1;
    if (lane < 0) continue;
    if (l.trim() === MARK && !cards.some((c) => c.lane === lane)) {
      lanes[lane].mark = i;
      continue;
    }
    const m = CARD.exec(l);
    if (!m) continue;
    // the card's block: the lines indented under it, an empty line between two of them included (a trimmed blank inside its content)
    let to = i + 1;
    for (let j = i + 1; j < lines.length && (!lines[j].trim() || /^[ \t]/.test(lines[j])); j++) if (/^[ \t]/.test(lines[j])) to = j + 1;
    const text = m[2].trim();
    const key = [`${m[1] === undefined ? "" : "[?] "}${text.replace(DONE_ON, "").trim()}`, ...lines.slice(i + 1, to).map((s) => s.trimEnd())].join("\n");
    cards.push({ lane, from: i, to, ticked: m[1] !== undefined && m[1] !== " ", text, key });
    i = to - 1;
  }
  return { lines, eol, lanes, cards };
}

// which lanes count as done, which to leave alone (Cancelled), where a completed step goes and where a reopened one goes (-1: none)
function roles(b: Board, statuses: StatusDef[], cfg: AutoStatusConfig) {
  const { started, finished, notStarted } = autoStatusTargets(statuses, cfg);
  const status = (l: Lane) => laneStatus(statuses, l.title);
  const done = b.lanes.map((l) => l.mark >= 0 || status(l)?.group === "completed");
  const skip = b.lanes.map((l) => status(l)?.group === "cancelled");
  const find = (want: (l: Lane, i: number) => boolean) => b.lanes.findIndex(want);
  const named = (ids: (string | undefined)[]) => find((l) => {
    const id = status(l)?.id;
    return !!id && ids.includes(id);
  });
  let target = find((l) => l.mark >= 0);
  if (target < 0) target = named([finished]);
  if (target < 0) target = find((_, i) => done[i]);
  let reopen = named([started]);
  if (reopen < 0) reopen = named(notStarted);
  if (reopen < 0) reopen = find((_, i) => !done[i] && !skip[i]);
  return { done, skip, target, reopen };
}

type Result = { text: string; line: number }; // the note's new text and the card's new line

// the card ticked or not where it is; with `mark`, its lane gets the Complete mark above its first card when it has none
function tickInPlace(b: Board, c: Card, ticked: boolean, mark: boolean): Result {
  const lines = b.lines.slice();
  lines[c.from] = tickLine(lines[c.from], ticked) ?? lines[c.from];
  let line = c.from;
  if (mark && b.lanes[c.lane].mark < 0) {
    const first = b.cards.find((x) => x.lane === c.lane)!;
    lines.splice(first.from, 0, MARK);
    if (c.from >= first.from) line++;
  }
  return { text: lines.join(b.eol), line };
}

// the card, with everything under it, moved to the top of lane `to` (where Kanban's own "Move to list" puts a card), ticked or not
function moveTo(b: Board, c: Card, to: number, ticked: boolean, mark: boolean): Result {
  const lines = b.lines.slice();
  const block = lines.slice(c.from, c.to);
  block[0] = tickLine(block[0], ticked) ?? block[0];
  const lane = b.lanes[to];
  const first = b.cards.find((x) => x.lane === to && x !== c);
  let at = first ? first.from : lane.mark >= 0 ? lane.mark + 1 : lane.head + 1 + (lines[lane.head + 1]?.trim() === "" ? 1 : 0);
  const head = mark && lane.mark < 0 ? [MARK] : [];
  lines.splice(c.from, c.to - c.from);
  if (at >= c.to) at -= c.to - c.from;
  lines.splice(at, 0, ...head, ...block);
  return { text: lines.join(b.eol), line: at + head.length };
}

// the details panel ticked (`done`) or unticked the card on `line` whose text is `card`: the note as that one action leaves it. null when the
// line no longer holds that card (the board changed since it was read)
export function stepAction(text: string, line: number, card: string, done: boolean, statuses: StatusDef[], cfg: AutoStatusConfig): Result | null {
  const b = readBoard(text);
  const c = b.cards.find((x) => x.from === line);
  if (!c || c.text !== card) return null;
  const r = roles(b, statuses, cfg);
  if (r.target < 0 || r.skip[c.lane]) return tickInPlace(b, c, done, false);
  if (done && !r.done[c.lane]) return moveTo(b, c, r.target, true, true);
  if (!done && r.done[c.lane] && r.reopen >= 0) return moveTo(b, c, r.reopen, false, false);
  return tickInPlace(b, c, done, done && c.lane === r.target);
}

// what a Kanban task waits for, typed in the details panel, is a step of its own: a new unticked card at the end of the lane named like a
// blocked status (where Kanban's "Add a card" puts one), so the board and the panel say the same thing. With several such lanes, the one
// of the task's own status (`prefer`), else the first. A step already open there under the same words isn't written twice (the note comes
// back as it is). Null on a board without such a lane
// shortcut: always the lane's end, a board set to add new cards on top is not followed; read its setting if a team asks for that
export function addBlockedStep(text: string, step: string, statuses: StatusDef[], prefer?: string): string | null {
  const b = readBoard(text);
  const held = b.lanes.map((l, i) => ({ i, status: laneStatus(statuses, l.title) })).filter((x) => x.status?.group === "deferred");
  const at = (held.find((x) => x.status!.id === prefer) ?? held[0])?.i ?? -1;
  const card = step.replace(/\s*\r?\n\s*/g, " ").trim();
  if (at < 0 || !card) return null;
  if (b.cards.some((c) => c.lane === at && !c.ticked && c.text === card)) return text;
  const lane = b.lanes[at];
  const last = b.cards.filter((c) => c.lane === at).pop();
  const line = last ? last.to : lane.mark >= 0 ? lane.mark + 1 : lane.head + 1 + (b.lines[lane.head + 1]?.trim() === "" ? 1 : 0);
  const lines = b.lines.slice();
  lines.splice(line, 0, `- [ ] ${card}`);
  return lines.join(b.eol);
}

// a save of the Kanban board: `before` is the note as it was, `after` as the person's one action left it. The note finishing that action
// (above), or null when there is nothing to finish: the action already reads right (a drag into or out of a marked Done lane), it changed
// no tick and no lane (an edit, a new card), it touched a step already lying out of place (left as it is), or it changed several steps at once
export function settleSteps(before: string, after: string, statuses: StatusDef[], cfg: AutoStatusConfig): string | null {
  if (!before || before === after) return null;
  const A = readBoard(after);
  const r = roles(A, statuses, cfg);
  if (r.target < 0) return null;
  const B = readBoard(before);
  const was = roles(B, statuses, cfg).done;
  // each card found before by its text and order; a text held by more or fewer cards than before pairs nothing
  const olds = new Map<string, Card[]>();
  for (const c of B.cards) olds.set(c.key, [...(olds.get(c.key) ?? []), c]);
  const count = new Map<string, number>();
  for (const c of A.cards) count.set(c.key, (count.get(c.key) ?? 0) + 1);
  const seen = new Map<string, number>();
  const acts: (() => Result)[] = [];
  for (const c of A.cards) {
    const n = seen.get(c.key) ?? 0;
    seen.set(c.key, n + 1);
    const p = olds.get(c.key)?.length === count.get(c.key) ? olds.get(c.key)![n] : undefined;
    if (!p || r.skip[c.lane]) continue;
    const moved = B.lanes[p.lane].title !== A.lanes[c.lane].title;
    const inDone = r.done[c.lane];
    if (c.ticked && !inDone && !moved && !p.ticked) acts.push(() => moveTo(A, c, r.target, true, true)); // ticked in an open lane
    else if (c.ticked && !inDone && moved && was[p.lane]) acts.push(() => tickInPlace(A, c, false, false)); // dragged out of Done, still ticked
    else if (!c.ticked && inDone && !moved && p.ticked && r.reopen >= 0) acts.push(() => moveTo(A, c, r.reopen, false, false)); // unticked in Done
    else if (!c.ticked && inDone && moved && !was[p.lane]) acts.push(() => tickInPlace(A, c, true, true)); // dragged into Done, no mark
    else if (c.ticked && inDone && !moved && !p.ticked && A.lanes[c.lane].mark < 0) acts.push(() => tickInPlace(A, c, true, true)); // ticked in Done
  }
  return acts.length === 1 ? acts[0]().text : null;
}
