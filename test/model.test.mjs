// Tests for buildRows, milestone detection, and group span rollup
import { bodyOf, withBody, isBare, lastStatus, addStatusLine, movePaths, buildRows, kanbanLanes, listOf, listWith, newStatus, cardProgress, kanbanStep, stepSigns, kanbanArchived, kanbanText, anchorStart, anchorEnd, subtreePaths, parseStored, combineDateTime, toInstant, inferStatusGroup, statusGroupOf, customFieldIssues, validCustomFields, readCustomValue, customValueText, parseCustomInput, setCardDone, withoutName, applyStatus, extension, cardDoneOn, cardLabel, seeSteps, stepsSig, sprintNote } from "./model.mjs";

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) {
    pass++;
    console.log("  ok  -", name);
  } else {
    fail++;
    console.error("FAIL  -", name);
  }
}

// kanban progress: 100% only when all are done, 0% only when none are
check("cardProgress 199/200 is 99", cardProgress(199, 200) === 99);
check("cardProgress all done is 100", cardProgress(200, 200) === 100);
check("cardProgress 1/201 is 1", cardProgress(1, 201) === 1);
check("cardProgress 0 cards is 0", cardProgress(0, 5) === 0);
// a small stand-in for Obsidian's metadata (headings, list items, thematic breaks)
function fakeCache(text) {
  const cache = { headings: [], listItems: [], sections: [] };
  let offset = 0;
  text.split("\n").forEach((line, i) => {
    const position = { start: { line: i, col: 0, offset }, end: { line: i, col: line.length, offset: offset + line.length } };
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    const li = line.match(/^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[(.)\]\s+)?/);
    if (h) cache.headings.push({ level: h[1].length, heading: h[2], position });
    else if (line.trim() === "***") cache.sections.push({ type: "thematicBreak", position });
    else if (li) cache.listItems.push({ parent: li[1] ? i - 1 : -i, task: li[2], position });
    offset += line.length + 1;
  });
  return [cache, text];
}
const lanesOf = (text) => kanbanLanes(...fakeCache(text)).map((l) => `${l.title}:${l.cards.map((c) => `${c.text}${c.done ? "✓" : ""}`).join("+")}`).join(" | ");

// any bullet in a lane is a card, checkbox or not
check("kanbanLanes: every bullet is a card", lanesOf(["## Todo", "- idea", "+ [x] done", "1. [ ] numbered", "## Done", "- [x] shipped"].join("\n")) === "Todo:idea+done✓+numbered | Done:shipped✓");
// the archive (## Archive after ***) is neither a lane nor counted
const archived = ["## Doing", "- [ ] a", "- [ ] b", "## Done", "- [x] c", "", "***", "", "## Archive", "", "- [x] old 1", "- [x] old 2"].join("\n");
check("kanbanLanes: the archive isn't counted", lanesOf(archived) === "Doing:a+b | Done:c✓");
check("kanbanLanes: the same count without the text", kanbanLanes(fakeCache(archived)[0]).flatMap((l) => l.cards).length === 3);
// with the statuses, a step in a lane named like a Completed status is done even unticked (dragged there on a board without Kanban's mark)
const KSTAT = [{ id: "todo", label: "To do", group: "active" }, { id: "done", label: "Done", group: "completed" }];
const byLane = kanbanLanes(...fakeCache(["## To do", "- [ ] a", "## Done", "- [ ] b", "- [x] c"].join("\n")), KSTAT);
check("kanbanLanes: a step in the Done lane is done, ticked or not; its tick is kept apart", byLane[1].done === true && byLane[1].cards.every((c) => c.done) && byLane[1].cards[0].ticked === false && byLane[0].cards[0].done === false);
check("kanbanLanes: without the statuses a tick alone counts, as before", kanbanLanes(...fakeCache(["## Done", "- [ ] b"].join("\n")))[0].cards[0].done === false);

// ticking a card from the panel: that line only, and only while it's the same card
const board = ["## Doing", "- [ ] a [[x|y]]", "- b", "## Done", "- [x] c\r"].join("\n");
const cardLine = (text) => kanbanLanes(...fakeCache(text)).flatMap((l) => l.cards).find((c) => c.text === "a [[x|y]]").line;
check("setCardDone: ticks the box", setCardDone(board, cardLine(board), "a [[x|y]]", true) === board.replace("- [ ] a", "- [x] a"));
check("setCardDone: a card without a checkbox gets one", setCardDone(board, 2, "b", true) === board.replace("- b", "- [x] b"));
check("setCardDone: unticks a CRLF line too", setCardDone(board, 4, "c", false) === board.replace("- [x] c", "- [ ] c"));
check("withoutName: drops the name and the separator", withoutName("DB Adapter — כתיבת מתאם", "DB Adapter") === "כתיבת מתאם");
check("withoutName: no separator, no change", withoutName("DB Adaptery x", "DB Adapter") === "DB Adaptery x");
check("withoutName: a card that is only the name stays", withoutName("DB Adapter", "DB Adapter") === "DB Adapter");
check("setCardDone: writes nothing when the line holds another card", setCardDone(board, 2, "a [[x|y]]", true) === null);
// a tick adds nothing to the card; an untick removes an earlier "✅ date"
check("setCardDone: a tick adds no text", setCardDone(board, 2, "b", true) === board.replace("- b", "- [x] b"));
const dated = board.replace("- [x] c\r", "- [x] c ✅ 2026-11-15 ✅ 2026-11-16\r");
check("setCardDone: an untick removes every ✅ date, keeping CRLF", setCardDone(dated, 4, "c ✅ 2026-11-15 ✅ 2026-11-16", false) === board.replace("- [x] c\r", "- [ ] c\r"));
check("setCardDone: a tick keeps a ✅ date already there", setCardDone(dated, 4, "c ✅ 2026-11-15 ✅ 2026-11-16", true) === dated);
// the day this computer first saw a step ticked
const C = (text, done) => ({ text, done });
const base = seeSteps(undefined, [C("a", true), C("b", false)], "2026-11-18", "2026-10-19");
check("seeSteps: a board seen for the first time dates nothing", base.done.join() === "a" && Object.keys(base.on).length === 0);
const next = seeSteps(base, [C("a", true), C("[[Pool|b]]", true), C("c", false)], "2026-11-19", "2026-10-20");
check("seeSteps: a newly ticked step gets today, by its label", next.on.b === "2026-11-19" && next.on.a === undefined);
check("seeSteps: unticking drops the date", seeSteps(next, [C("b", false)], "2026-11-20", "2026-10-21").on.b === undefined);
check("seeSteps: an archived step keeps its date", seeSteps(next, [C("a", true)], "2026-11-20", "2026-10-21").on.b === "2026-11-19");
check("seeSteps: old dates are let go", seeSteps(next, [C("a", true), C("b", true)], "2026-12-25", "2026-11-25").on.b === undefined);
check("seeSteps: a step already dated keeps its first day", seeSteps(next, [C("a", true), C("b", true)], "2026-11-21", "2026-10-22").on.b === "2026-11-19");
// any change to a board's steps is news on the task (its people update the steps, not a status line): the day it is first seen
const L = (title, ...cards) => ({ title, cards: cards.map((c) => C(c.replace(/^x /, ""), c.startsWith("x "))) });
const sig0 = stepsSig([L("To do", "a", "b"), L("Done")]);
check("stepsSig: the same steps read the same, whatever the spacing; a step's date moved is a change", sig0 === stepsSig([L("To do ", "a ", " b"), L("Done")]) && sig0 !== stepsSig([L("To do", "a @{2026-12-10}", "b"), L("Done")]));
check("stepsSig: a step added, edited, moved, ticked or removed changes it", [[L("To do", "a", "b", "c"), L("Done")], [L("To do", "a", "b2"), L("Done")], [L("To do", "a"), L("Done", "b")], [L("To do", "x a", "b"), L("Done")], [L("To do", "a"), L("Done")]].every((l) => stepsSig(l) !== sig0));
const first = seeSteps(undefined, [C("a", false)], "2026-12-01", "2026-11-01", "s1");
check("seeSteps: the first sight of a board is a baseline, not news", first.sig === "s1" && first.changed === undefined);
const moved = seeSteps(first, [C("a", false)], "2026-12-03", "2026-11-03", "s2");
check("seeSteps: a changed board is news today; an unchanged one keeps its day", moved.changed === "2026-12-03" && seeSteps(moved, [C("a", false)], "2026-12-07", "2026-11-07", "s2").changed === "2026-12-03");
check("seeSteps: a board kept before its steps were fingerprinted only sets the baseline", seeSteps(base, [C("a", true)], "2026-12-07", "2026-11-07", "s3").changed === undefined);
// an upgrade or a setting is never work done: a record from before `since` was kept, or a change of which lane counts as done, dates nothing
const before = { done: ["a"], on: {} };
const upgraded = seeSteps(before, [C("a", true), C("b", true)], "2026-12-10", "2026-11-10", "s", "Done");
check("seeSteps: the first look after an upgrade dates nothing and starts counting today", upgraded.on.b === undefined && upgraded.since === "2026-12-10" && upgraded.done.join() === "a,b");
const regrouped = seeSteps(upgraded, [C("a", true), C("b", true), C("c", true)], "2026-12-11", "2026-11-11", "s", "Done|Shipped");
check("seeSteps: another lane counting as done dates nothing; the first day stays", regrouped.on.c === undefined && regrouped.since === "2026-12-10");
check("seeSteps: after that, a step done is dated again", seeSteps(regrouped, [C("a", true), C("b", true), C("c", true), C("d", true)], "2026-12-12", "2026-11-12", "s", "Done|Shipped").on.d === "2026-12-12");
check("stepsSig: a step done only by its lane reads as unticked (a setting changes no step)", stepsSig([{ title: "Done", cards: [{ text: "b", done: true, ticked: false }] }]) === stepsSig([{ title: "Done", cards: [{ text: "b", done: false }] }]));
check("cardDoneOn: reads the ✅ date", cardDoneOn("Connection pool ✅ 2026-11-14") === "2026-11-14" && cardDoneOn("Connection pool") === undefined);
check("cardLabel: hides the ✅ date", cardLabel("[[Connection pool|מאגר חיבורים]] ✅ 2026-11-14") === "מאגר חיבורים");

// the status and its completion day (the day it entered the Completed group)
const ST = [{ id: "todo", label: "To do", color: "#888", group: "active" }, { id: "done", label: "Done", color: "#0a0", group: "completed" }, { id: "shipped", label: "Shipped", color: "#0b0", group: "completed" }, { id: "blocked", label: "Blocked", color: "#e44", group: "deferred" }, { id: "waiting", label: "Waiting", color: "#e84", group: "deferred" }];
const KEYS = { status: "status", completed: "completed", blocker: "blocker", blockedSince: "blockedSince" };
const fmAfter = (fm, id, today) => (applyStatus(fm, KEYS, ST, id, today), JSON.stringify(fm));
check("applyStatus: entering the Completed group writes the day", fmAfter({ status: "todo" }, "done", "2026-11-15") === '{"status":"done","completed":"2026-11-15"}');
check("applyStatus: moving between completed statuses keeps the date", fmAfter({ status: "done", completed: "2026-11-10" }, "shipped", "2026-11-15") === '{"status":"shipped","completed":"2026-11-10"}');
check("applyStatus: leaving the Completed group clears the date", fmAfter({ status: "done", completed: "2026-11-10" }, "todo", "2026-11-15") === '{"status":"todo"}');
check("applyStatus: clearing the status clears the date too", fmAfter({ status: "done", completed: "2026-11-10" }, undefined, "2026-11-15") === "{}");
check("applyStatus: a completed status without a date gets one", fmAfter({ status: "done" }, "done", "2026-11-15") === '{"status":"done","completed":"2026-11-15"}');
check("applyStatus: the blocker reason stays while the task stays in the Deferred group", fmAfter({ status: "blocked", blocker: "security review" }, "waiting", "2026-11-15") === '{"status":"waiting","blocker":"security review"}');
check("applyStatus: leaving the Deferred group clears the blocker reason", fmAfter({ status: "blocked", blocker: "security review" }, "todo", "2026-11-15") === '{"status":"todo"}');
check("applyStatus: entering the Deferred group records the day", fmAfter({ status: "todo" }, "blocked", "2026-11-15") === '{"status":"blocked","blockedSince":"2026-11-15"}');
check("applyStatus: moving between deferred statuses keeps that day", fmAfter({ status: "blocked", blockedSince: "2026-11-10" }, "waiting", "2026-11-15") === '{"status":"waiting","blockedSince":"2026-11-10"}');
check("applyStatus: a task blocked before the day was recorded gets none later (unknown stays unknown)", fmAfter({ status: "blocked" }, "waiting", "2026-11-15") === '{"status":"waiting"}');
check("applyStatus: leaving the Deferred group clears the day, to done as well", fmAfter({ status: "blocked", blockedSince: "2026-11-10" }, "todo", "2026-11-15") === '{"status":"todo"}' && fmAfter({ status: "blocked", blockedSince: "2026-11-10" }, "done", "2026-11-15") === '{"status":"done","completed":"2026-11-15"}');

// an extension: the due date moved later once the work is under way; the first keeps the date it replaced as the planned one
const ext = (was, end, today = "2026-12-07") => JSON.stringify(extension(was, end, ["todo"], today));
check("extension: pushed out after its start day counts, keeping the old due date as planned", ext({ start: "2026-12-01", end: "2026-12-03", status: "todo" }, "2026-12-10") === '{"planned":"2026-12-03","extensions":1}');
check("extension: a second one keeps the first plan and counts on", ext({ start: "2026-12-01", end: "2026-12-10", status: "in-progress", planned: "2026-12-03", extensions: 1 }, "2026-12-15") === '{"planned":"2026-12-03","extensions":2}');
check("extension: planning moves nothing (before the start day, or on it)", ext({ start: "2026-12-09", end: "2026-12-10", status: "todo" }, "2026-12-14") === "null" && ext({ start: "2026-12-07", end: "2026-12-07", status: "todo" }, "2026-12-10") === "null");
check("extension: work already started counts before its start day", ext({ start: "2026-12-09", end: "2026-12-10", status: "in-progress" }, "2026-12-14") === '{"planned":"2026-12-10","extensions":1}');
check("extension: pulling a date in, keeping it, or giving a first due date is none", ext({ start: "2026-12-01", end: "2026-12-10" }, "2026-12-08") === "null" && ext({ start: "2026-12-01", end: "2026-12-10" }, "2026-12-10") === "null" && ext({ start: "2026-12-01" }, "2026-12-10") === "null" && ext({ start: "2026-12-01", end: "2026-12-10" }, undefined) === "null");
check("extension: a deadline with no start counts once its day has passed", ext({ end: "2026-12-06", status: "todo" }, "2026-12-09") === '{"planned":"2026-12-06","extensions":1}' && ext({ end: "2026-12-08", status: "todo" }, "2026-12-09") === "null");
{
  const keys = { ...KEYS, deviation: "סיבת_העיכוב" };
  const fm = { status: "blocked", blocker: "waiting for a slot", סיבת_העיכוב: "the first slot was unavailable" };
  for (const next of ["todo", "done", "todo", undefined]) applyStatus(fm, keys, ST, next, "2026-11-15");
  check("changing or clearing status keeps the recorded delay reason under its configured key", fm.סיבת_העיכוב === "the first slot was unavailable" && fm.blocker === undefined);
}
check("applyStatus: a reason on a note that wasn't deferred is left alone by other status changes", fmAfter({ status: "todo", blocker: "[[Legal sign-off]]" }, "doing", "2026-11-15") === '{"status":"doing","blocker":"[[Legal sign-off]]"}' && fmAfter({ blocker: "x" }, "todo", "2026-11-15") === '{"blocker":"x","status":"todo"}');

// adding or removing one entry of a multi-valued field
check("listWith: adding to a single person makes a list", JSON.stringify(listWith("Ana", "Ben", true)) === '["Ana","Ben"]');
check("listWith: the same person (same display name) isn't added", listWith(["[[Ben]]"], "Ben", true) === undefined);
check("listWith: an unquoted [[x]] is kept, as text", JSON.stringify(listWith([["Ana"]], "Ben", true)) === '["[[Ana]]","Ben"]');
check("listWith: removing one keeps the other values as written", JSON.stringify(listWith(["Ana", 7, "Ben"], "Ben", false)) === '["Ana",7]');
check("listWith: a list stays a list", JSON.stringify(listWith(["Ana", "Ben"], "Ben", false)) === '["Ana"]');
check("listWith: removing the last person gives null (the key goes)", listWith("Ana", "Ana", false) === null);
// replacing all of them at once (the people a proposal sets)
check("listOf: those who stay are kept as written, new names go in as given", JSON.stringify(listOf(["[[People/Noa Levi|Noa]]", "Dan"], ["Noa", "Dan", "Eli"])) === '["[[People/Noa Levi|Noa]]","Dan","Eli"]');
check("listOf: a list stays a list, a single value stays single, none gives null", JSON.stringify(listOf(["[[Noa]]"], ["Eli"])) === '["Eli"]' && listOf("Noa", ["Eli"]) === "Eli" && listOf("Noa", []) === null && JSON.stringify(listOf("Noa", ["Noa", "Eli"])) === '["Noa","Eli"]');
check("listWith: removing someone who isn't there changes nothing", listWith("Ana", "Ben", false) === undefined);


// a new status: id from the label (numbered), an unused palette colour
const st0 = [{ id: "todo", label: "To do", color: "#ef4444", group: "active" }];
const st1 = newStatus(st0, "In review");
check("newStatus: the id comes from the label", st1.id === "in-review" && st1.label === "In review" && st1.group === "active");
check("newStatus: an unused colour", st1.color !== "#ef4444");
check("newStatus: the same label gets numbered", newStatus([...st0, st1], "In review").id === "in-review-2");

// milestone collapses to its due date
const ms = { milestone: true, end: "2026-02-10" };
check("anchorStart(milestone)=end", anchorStart(ms) === "2026-02-10");
check("anchorEnd(milestone)=end", anchorEnd(ms) === "2026-02-10");

// time parsing, timezone conversion, combining
const eq = (p, date, time) => p != null && p.date === date && p.time === time;
check("parseStored(date only)", eq(parseStored("2026-06-12", "+09:00"), "2026-06-12", undefined));
check("parseStored(naive stays as is)", eq(parseStored("2026-06-12T09:30", "+00:00"), "2026-06-12", "09:30"));
check("parseStored(one-digit hour)=07:00", eq(parseStored("2026-06-12T7:00", "+09:00"), "2026-06-12", "07:00"));
check("parseStored(invalid time)=date only", eq(parseStored("2026-06-12T25:00", "+09:00"), "2026-06-12", undefined));
check("parseStored(invalid value)=undefined", parseStored("TBD", "+09:00") === undefined);
check("parseStored(null)=undefined", parseStored(null, "+09:00") === undefined);
check("parseStored(same TZ)", eq(parseStored("2026-06-12T09:00+09:00", "+09:00"), "2026-06-12", "09:00"));
check("parseStored(+09:00→GMT)", eq(parseStored("2026-06-12T09:00+09:00", "+00:00"), "2026-06-12", "00:00"));
check("parseStored(Z→+09:00)", eq(parseStored("2026-06-12T09:00Z", "+09:00"), "2026-06-12", "18:00"));
check("parseStored(crosses into another day)", eq(parseStored("2026-06-12T01:00+09:00", "-05:00"), "2026-06-11", "11:00"));
check("parseStored(half-hour TZ)", eq(parseStored("2026-06-12T09:00+09:00", "+05:30"), "2026-06-12", "05:30"));
check("combineDateTime(adds the offset)", combineDateTime("2026-06-12", "09:30", "+09:00") === "2026-06-12T09:30+09:00");
check("combineDateTime(negative offset)", combineDateTime("2026-06-12", "09:30", "-05:00") === "2026-06-12T09:30-05:00");
check("combineDateTime(date only)", combineDateTime("2026-06-12", "", "+09:00") === "2026-06-12");
check("combineDateTime(no date)=undefined", combineDateTime(undefined, "09:30", "+09:00") === undefined);
// round-trip: write then read back yields the same display
check("round-trip(write→read)", eq(parseStored(combineDateTime("2026-06-12", "09:30", "+09:00"), "+09:00"), "2026-06-12", "09:30"));

// wall clock → absolute instant (for notification triggers)
check("toInstant(+09:00)", toInstant("2026-06-12", "09:00", "+09:00") === Date.UTC(2026, 5, 12, 0, 0));
check("toInstant(GMT)", toInstant("2026-06-12", "09:00", "+00:00") === Date.UTC(2026, 5, 12, 9, 0));
check("toInstant(-05:00)", toInstant("2026-06-12", "09:00", "-05:00") === Date.UTC(2026, 5, 12, 14, 0));

// multi-level nesting
const tasks = [
  { path: "p/Cleaning/Floor/Sweeping.md", name: "Sweeping", groups: ["Cleaning", "Floor"], start: "2026-02-01", end: "2026-02-03", after: [], milestone: false },
  { path: "p/Cleaning/Floor/Mopping.md", name: "Mopping", groups: ["Cleaning", "Floor"], start: "2026-02-04", end: "2026-02-07", after: [], milestone: false },
  { path: "p/Cleaning/Bath/Drain.md", name: "Drain", groups: ["Cleaning", "Bath"], start: "2026-02-08", end: "2026-02-10", after: [], milestone: false },
  { path: "p/Cleaning/Bath/Report.md", name: "Report", groups: ["Cleaning", "Bath"], end: "2026-02-10", after: [], milestone: true },
];

const rows = buildRows(tasks);
const groupRows = rows.filter((r) => r.kind === "group");
const taskRows = rows.filter((r) => r.kind === "task");
check("three group rows (Cleaning/Floor/Bath)", groupRows.length === 3);
check("four task rows", taskRows.length === 4);

const top = rows[0];
check("Cleaning comes first (depth 0)", top.kind === "group" && top.group === "Cleaning" && top.depth === 0);
check("Cleaning span = 2/1..2/10", top.span?.start === "2026-02-01" && top.span?.end === "2026-02-10");

const floor = groupRows.find((r) => r.group === "Floor");
check("Floor is depth 1", floor.depth === 1);
check("Floor span = 2/1..2/7", floor.span?.start === "2026-02-01" && floor.span?.end === "2026-02-07");

const bath = groupRows.find((r) => r.group === "Bath");
check("Bath span = 2/8..2/10", bath.span?.start === "2026-02-08" && bath.span?.end === "2026-02-10");

// its tasks at depth 2
const floorIdx = rows.indexOf(floor);
check("the row after Floor is a task (depth 2)", rows[floorIdx + 1].kind === "task" && rows[floorIdx + 1].depth === 2);

// collapse hides children
const collapsedRows = buildRows(tasks, new Set(["Cleaning"]));
check("collapsing Cleaning leaves one row (Cleaning itself)", collapsedRows.length === 1 && collapsedRows[0].group === "Cleaning");

// collapse only Floor
const c2 = buildRows(tasks, new Set(["Cleaning/Floor"]));
check("collapsing Floor hides Sweeping/Mopping", !c2.some((r) => r.task?.name === "Sweeping"));
check("collapsing Floor keeps the Bath tasks", c2.some((r) => r.task?.name === "Drain"));

// a folder's own tasks come before its subfolders (after them they'd read as part of the subfolder above)
const mixed = buildRows([
  { path: "p/Root task.md", name: "Root task", groups: [], start: "2026-02-01", end: "2026-02-01", milestone: false },
  { path: "p/A/In A.md", name: "In A", groups: ["A"], start: "2026-02-02", end: "2026-02-02", milestone: false },
]);
check("tasks at the root come before the folders", mixed[0].kind === "task" && mixed[0].task.name === "Root task" && mixed[1].group === "A");

// ----- kanban bodies -----
check("kanban: lanes, cards and done", lanesOf(["## To do", "", "- [ ] Header", "- [ ] Footer", "  - [x] nested, not a card", "", "## Done", "", "**Complete**", "- [x] Setup"].join("\n")) === "To do:Header+Footer | Done:Setup✓");
check("kanban: a list before the first lane is ignored", lanesOf("- [ ] stray\n## L\n- card") === "L:card");

// a sprint note: by its tags; a Kanban task only by its frontmatter tags (its cards' tags are its steps')
check("sprint: a plain note tagged anywhere, a Kanban task only in its frontmatter", sprintNote("note", [], ["sprint/12"]) && sprintNote("kanban", ["#sprint"], ["sprint"]) && !sprintNote("kanban", [], ["sprint/12", "backend"]));
// a kanban's current and next card
const KS = [{ id: "todo", label: "To do", group: "active" }, { id: "in-progress", label: "In progress", group: "active" }, { id: "blocked", label: "Blocked", group: "deferred" }, { id: "done", label: "Done", group: "completed" }];
const lane = (title, ...cards) => ({ title, cards: cards.map((c) => ({ text: c.replace(/^x /, ""), done: c.startsWith("x ") })) });
check("kanban: now is the first unticked card in the started lane", JSON.stringify(kanbanStep([lane("To do", "a"), lane("In progress", "x b", "c"), lane("Done", "x d")], KS, "in-progress")) === '{"card":"c","stage":"In progress","now":true}');
check("kanban: with no current card, next skips the blocked and done lanes", JSON.stringify(kanbanStep([lane("Blocked", "z"), lane("To do", "x a", "b"), lane("In progress", "x c")], KS, "in-progress")) === '{"card":"b","stage":"To do"}');
check("kanban: step lanes (not statuses) are read in order, formatting stripped", JSON.stringify(kanbanStep([lane("שלב 1", "x א"), lane("שלב 2", "[[DB|חיבור]] @{2026-11-10}")], KS, "in-progress")) === '{"card":"חיבור","stage":"שלב 2"}');
check("kanban: nothing when every card is done", JSON.stringify(kanbanStep([lane("To do", "x a")], KS, "in-progress")) === "{}");

// what the steps say beyond their count: the work has started, and what it is held up on
const NS = ["todo"];
check("steps: nothing ticked and everything in To do is not started", !stepSigns([lane("To do", "a", "b")], KS, NS).moved);
check("steps: a tick says the work has started, wherever the card sits", stepSigns([lane("To do", "x a", "b")], KS, NS).moved);
check("steps: an open card past the not-started lanes says so too", stepSigns([lane("To do", "a"), lane("In progress", "b")], KS, NS).moved && stepSigns([lane("done", "b")], KS, NS).moved);
check("steps: phase lanes only count their ticks", !stepSigns([lane("שלב 1", "a")], KS, NS).moved && stepSigns([lane("שלב 1", "x a")], KS, NS).moved);
{
  // Kanban writes a lane with a card limit as "In progress (2)": still that status's lane
  const limited = stepSigns([lane("To do", "a"), lane("In progress (2)", "b"), lane("Blocked (2)", "wait for DBA")], KS, NS);
  check("steps: a lane with a card limit is its status's lane", limited.moved && limited.stuck.map((c) => c.text).join() === "wait for DBA");
}
check("steps: a card in a Cancelled lane is no start", !stepSigns([lane("Dropped", "a")], [...KS, { id: "drop", label: "Dropped", group: "cancelled" }], NS).moved);
check("steps: open cards in a Blocked lane are what the task is held up on", stepSigns([lane("blocked", "wait for DBA", "x old"), lane("To do", "b")], KS, NS).stuck.map((c) => c.text).join() === "wait for DBA" && stepSigns([lane("To do", "b")], KS, NS).stuck.length === 0);
check("kanban: an archive holding cards means steps were done", kanbanArchived(fakeCache(archived)[0]) && !kanbanArchived(fakeCache("## To do\n- [ ] a")[0]) && !kanbanArchived(null));
// a new board: a lane per status, the Completed one ticking what is dropped in it, checkboxes shown, no card yet
const fresh = kanbanText(KS);
check("kanban: a new board is set up for ticking", fresh.startsWith("---\nkanban-plugin: board\n---\n") && fresh.includes("## Done\n\n**Complete**\n") && !fresh.includes("## To do\n\n**Complete**") && fresh.includes('"show-checkboxes":true') && lanesOf(fresh) === "To do: | In progress: | Blocked: | Done:");

// ----- subtask nesting -----
const sub = [
  { path: "p/F/Parent.md", name: "Parent", groups: ["F"], start: "2026-03-01", end: "2026-03-02", after: [], milestone: false },
  { path: "p/F/Child.md", name: "Child", groups: ["F"], start: "2026-03-05", end: "2026-03-08", after: [], milestone: false, parent: "p/F/Parent.md" },
];
// nest by parent
const nestRows = buildRows(sub, new Set(), [], undefined, true);
const pRow = nestRows.find((r) => r.task?.name === "Parent");
const cRow = nestRows.find((r) => r.task?.name === "Child");
check("the parent row hasChildren", pRow.hasChildren === true);
check("the child is one level deeper than the parent", cRow.depth === pRow.depth + 1);
check("the parent's rollup span = 3/1..3/8", pRow.span?.start === "2026-03-01" && pRow.span?.end === "2026-03-08");

// collapsing the parent hides the child
const nestCollapsed = buildRows(sub, new Set(["p/F/Parent.md"]), [], undefined, true);
check("collapsing the parent hides the child", !nestCollapsed.some((r) => r.task?.name === "Child"));
// a nested child is marked sub
check("only the nested child is sub", cRow.sub === true && !pRow.sub);

// without nesting, siblings stay flat
const flatRows = buildRows(sub);
check("without nesting, parent and child share a depth", flatRows.find((r) => r.task?.name === "Parent").depth === flatRows.find((r) => r.task?.name === "Child").depth);

// subtree includes self + descendants
check("subtreePaths is the parent + its child", JSON.stringify(subtreePaths(sub, "p/F/Parent.md").sort()) === JSON.stringify(["p/F/Child.md", "p/F/Parent.md"]));

// ── status groups ──
// the migration guess matches id or label
check("guess: done → completed", inferStatusGroup("done", "Done") === "completed");
check("guess: בוצע → completed", inferStatusGroup("butza", "בוצע") === "completed");
check("guess: cancelled → cancelled", inferStatusGroup("cancelled", "Cancelled") === "cancelled");
check("guess: בוטל → cancelled", inferStatusGroup("butal", "בוטל") === "cancelled");
check("guess: on hold → deferred", inferStatusGroup("on-hold", "On hold") === "deferred");
check("guess: blocked → deferred", inferStatusGroup("blocked", "Blocked") === "deferred");
check("guess: בהמתנה → deferred", inferStatusGroup("hamtana", "בהמתנה") === "deferred");
check("guess: in progress → active", inferStatusGroup("in-progress", "In progress") === "active");
check("guess: בביצוע (in progress) → active, not done", inferStatusGroup("bebitzua", "בביצוע") === "active");
check("guess: an unknown word → active", inferStatusGroup("review", "בבדיקה") === "active");
// completed wins on the first hit
check("guess: case is ignored", inferStatusGroup("DONE", "DONE") === "completed");

const statusDefs = [
  { id: "todo", label: "To do", color: "#000", group: "active" },
  { id: "done", label: "Done", color: "#000", group: "completed" },
];
check("statusGroupOf: a defined id", statusGroupOf(statusDefs, "done") === "completed");
check("statusGroupOf: no status is undefined", statusGroupOf(statusDefs, undefined) === undefined);
check("statusGroupOf: an empty string is undefined", statusGroupOf(statusDefs, "") === undefined);
// unknown ids stay unclassified
check("statusGroupOf: an unknown id is undefined", statusGroupOf(statusDefs, "ghost") === undefined);

// successorClosure moved to schedule.test.mjs

// ── Custom field ──
{
  const keys = { start: "start", end: "due", status: "status", assignee: "owner", after: "after", progress: "progress", milestone: "milestone", parent: "parent", gcalId: "gcalId", gcal: "gcal" };
  const cf = (id, key, type = "text") => ({ id, key, label: "", type });
  const settings = { keys, customFields: [cf("a", "client"), cf("b", " "), cf("c", "due"), cf("d", "tags"), cf("e", "client"), cf("f", "budget", "number")] };
  const issues = customFieldIssues(settings);
  check("cf: an empty key is empty", issues.get("b") === "empty");
  check("cf: a configured built-in key (the due date = due) is reserved", issues.get("c") === "reserved");
  check("cf: tags is reserved", issues.get("d") === "reserved");
  check("cf: the second use of a key is duplicate", issues.get("e") === "duplicate" && !issues.has("a"));
  check("cf: only the valid ones, in definition order", validCustomFields(settings).map((f) => f.id).join(",") === "a,f");

  check("cf read: text", readCustomValue("ACME", "text", "system") === "ACME");
  check("cf read: a number in a text field becomes a string", readCustomValue(42, "text", "system") === "42");
  check("cf read: a list in a text field stays an array", JSON.stringify(readCustomValue(["a", "", "b"], "text", "system")) === JSON.stringify(["a", "b"]));
  check("cf read: empty or null is undefined", readCustomValue("", "text", "system") === undefined && readCustomValue(null, "number", "system") === undefined);
  check("cf read: number", readCustomValue("12.5", "number", "system") === 12.5 && readCustomValue(3, "number", "system") === 3);
  check("cf read: a non-number is undefined", readCustomValue("abc", "number", "system") === undefined);
  check("cf read: a date keeps only the date part", readCustomValue("2024-05-06T10:30", "date", "system") === "2024-05-06");
  check("cf read: a non-date is undefined", readCustomValue("someday", "date", "system") === undefined);

  check("cf text: a list is comma-separated", customValueText(["a", "b"]) === "a, b" && customValueText(undefined) === "");
  check("cf input: empty deletes", parseCustomInput("  ", "text", false) === undefined);
  check("cf input: number", parseCustomInput(" 7 ", "number", false) === 7);
  check("cf input: a number that doesn't parse isn't written (null)", parseCustomInput("x", "number", false) === null);
  check("cf input: text that was a list goes back to a list", JSON.stringify(parseCustomInput("a, b ,", "text", true)) === JSON.stringify(["a", "b"]));
  check("cf input: text that was a single value stays as is", parseCustomInput("a, b", "text", false) === "a, b");
}

// splitting body and frontmatter (CRLF, an empty ---/---, none at all)
check("bodyOf: ordinary frontmatter", bodyOf("---\na: 1\n---\nhello\n") === "hello");
check("bodyOf: CRLF", bodyOf("---\r\na: 1\r\n---\r\nhello\r\n") === "hello");
check("bodyOf: an empty ---/--- stays out of the body", bodyOf("---\n---\nhello") === "hello" && bodyOf("---\n---") === "");
check("bodyOf: keeps the first line's indent (drops only blank lines)", bodyOf("---\na: 1\n---\n\n    code\n    more\n") === "    code\n    more");
check("bodyOf: no frontmatter", bodyOf("hello\n---\nx") === "hello\n---\nx");
check("withBody: adds no blank line right after the frontmatter", withBody("---\na: 1\n---\nold\n", "new") === "---\na: 1\n---\nnew\n");
check("withBody: CRLF frontmatter stays as is", withBody("---\r\na: 1\r\n---\r\nold", "new") === "---\r\na: 1\r\n---\r\nnew\n");
check("withBody: keeps an empty ---/---, and the body can be emptied", withBody("---\n---", "x") === "---\n---\nx\n" && withBody("---\na: 1\n---\nold", "") === "---\na: 1\n---\n");
check("withBody: no frontmatter", withBody("old", "new") === "new\n");

check("movePaths: follows file and folder renames", movePaths(["A/x.md", "A/sub/y.md", "B.md", "AB.md"], "A", "Z").join() === "Z/x.md,Z/sub/y.md,B.md,AB.md" && movePaths(["B.md"], "B.md", "C.md")[0] === "C.md");

// ── needs detail: a note nobody has written in yet ──
const template = "---\nstatus: todo\n---\n# Goal\n\n%% who is it for? %%\n\n## Done when\n\n%% a result someone can check\nand who accepts it %%\n\n## Next steps\n\n- [ ] \n1. \n\n***\n> \n";
check("isBare: a fresh copy of the template is bare", isBare(template));
check("isBare: an empty note is bare", isBare("") && isBare("---\nstatus: todo\n---\n"));
check("isBare: a sentence under a heading is detail", !isBare(template + "Ship the adapter to production.\n"));
check("isBare: a step with words is detail", !isBare("## Next steps\n- [ ] call Dana\n"));
check("isBare: a line of tags is detail too", !isBare("#urgent\n"));

// ── status lines: the newest one, and adding one ──
const status = "## Status\n2026-11-20 — form checked\n- 2026-12-01 — page drafted · next: review\n- [ ] 2026-12-02 ask security\n2026-12-20 — deadline\n2026-02-30 — no such day\nsee 2026-12-03 inline\n";
check("lastStatus: the newest line up to today, a list item or not, with its words", lastStatus(status, "2026-12-03")?.day === "2026-12-02" && lastStatus(status, "2026-12-03").text === "ask security");
check("lastStatus: the words come without the dash", lastStatus(status, "2026-12-01").text === "page drafted · next: review");
check("lastStatus: of two lines on one day, the upper one", lastStatus("2026-12-03 — second thought\n2026-12-03: first\n", "2026-12-03").text === "second thought");
check("lastStatus: a later date is a deadline, not an update", lastStatus("2026-12-20 — deadline\n", "2026-12-03") === undefined);
check("lastStatus: a date inside a line isn't a status line", lastStatus("see 2026-12-03 inline\n", "2026-12-03") === undefined);
check("lastStatus: an impossible date is ignored", lastStatus("2026-02-30 — x\n", "2026-12-03") === undefined);
check("lastStatus: the frontmatter's dates don't count", lastStatus("---\nstart: 2026-11-01\n---\nbody\n", "2026-12-03") === undefined);
check("lastStatus: CRLF notes read the same", lastStatus("## Status\r\n2026-12-02 — moved\r\n", "2026-12-03").text === "moved");
check("isBare: status lines alone leave a note still needing its detail", isBare(template + "## Status\n2026-12-02 — started\n") && !isBare(template + "A real goal.\n## Status\n2026-12-02 — started\n"));

const kit = "---\nstatus: doing\n---\n# מטרה\n\n## סטטוס\n\n%% הוסיפו שורה בראש הסעיף. לדוגמה 2026-12-03 — נבדק %%\n\n## קשור ל־\n";
const once = addStatusLine(kit, "2026-12-06", "נבדק הטופס · הבא: אישור");
check("addStatusLine: under the Status heading, above the template's hint", once === "---\nstatus: doing\n---\n# מטרה\n\n## סטטוס\n\n2026-12-06 — נבדק הטופס · הבא: אישור\n\n%% הוסיפו שורה בראש הסעיף. לדוגמה 2026-12-03 — נבדק %%\n\n## קשור ל־\n");
const twice = addStatusLine(once, "2026-12-07", "אושר");
check("addStatusLine: the next one goes on top of the last", twice.includes("## סטטוס\n\n2026-12-07 — אושר\n2026-12-06 — נבדק הטופס · הבא: אישור\n") && lastStatus(twice, "2026-12-07").text === "אושר");
check("addStatusLine: a list keeps its style (no checkbox)", addStatusLine("## Status\n\n- [x] 2026-12-01 — drafted\n", "2026-12-06", "sent") === "## Status\n\n- 2026-12-06 — sent\n- [x] 2026-12-01 — drafted\n");
check("addStatusLine: a heading followed by text keeps a blank line between", addStatusLine("## Updates\nold words\n", "2026-12-06", "sent") === "## Updates\n\n2026-12-06 — sent\n\nold words\n");
check("addStatusLine: dated lines in another section don't pull it there", addStatusLine("## Next steps\n- [ ] 2026-12-10 deliver\n\n## Status\n\n## Links\n", "2026-12-06", "sent") === "## Next steps\n- [ ] 2026-12-10 deliver\n\n## Status\n\n2026-12-06 — sent\n\n## Links\n");
check("addStatusLine: no Status section: above the first dated line", addStatusLine("Goal\n\n2026-12-01 — drafted\n", "2026-12-06", "sent") === "Goal\n\n2026-12-06 — sent\n2026-12-01 — drafted\n");
check("addStatusLine: no section and no dated line: at the end", addStatusLine("---\na: 1\n---\nGoal\n\n\n", "2026-12-06", "sent") === "---\na: 1\n---\nGoal\n\n2026-12-06 — sent\n" && addStatusLine("", "2026-12-06", "sent") === "2026-12-06 — sent\n");
check("addStatusLine: several lines become one; nothing to say changes nothing", addStatusLine("x\n", "2026-12-06", " a\n b  ") === "x\n\n2026-12-06 — a b\n" && addStatusLine("x\n", "2026-12-06", "  \n") === "x\n");
check("addStatusLine: a CRLF note stays CRLF", addStatusLine("---\r\na: 1\r\n---\r\n## Status\r\n", "2026-12-06", "sent") === "---\r\na: 1\r\n---\r\n## Status\r\n\r\n2026-12-06 — sent\r\n");
check("addStatusLine: a note ending at its closing --- keeps its frontmatter", addStatusLine("---\nstatus: todo\n---", "2026-12-14", "sent") === "---\nstatus: todo\n---\n2026-12-14 — sent\n" && addStatusLine("---\n---", "2026-12-14", "sent") === "---\n---\n2026-12-14 — sent\n" && addStatusLine("---\r\na: 1\r\n---", "2026-12-14", "sent") === "---\r\na: 1\r\n---\r\n2026-12-14 — sent\r\n");

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
