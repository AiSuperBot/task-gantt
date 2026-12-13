// Tests for the board's columns and the team's people
import { boardColumns, boardWhen, byPerson, cardParts, isSprint, quietSince, reportSections } from "./lanes.mjs";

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

const task = (o) => ({ path: `${o.name}.md`, groups: [], deps: [], milestone: false, tags: [], assignees: [], ...o });
const STATUSES = [
  { id: "todo", label: "To do", color: "#888", group: "active" },
  { id: "doing", label: "In progress", color: "#00f", group: "active" },
  { id: "done", label: "Done", color: "#0a0", group: "completed" },
];
const names = (cells) => cells.map((c) => c.map((t) => t.name).join("+")).join("|");

// ── columns ──
const A = task({ name: "A", status: "todo", assignees: ["Dana"] });
const B = task({ name: "B", status: "doing", assignees: ["Eli"] });
const C = task({ name: "C", status: "review", assignees: ["[[Noa]]"] }); // a status added on another computer
const D = task({ name: "D", status: "done", assignees: ["Dana"] });
const E = task({ name: "E" }); // no status
check("columns follow the settings' status order", boardColumns([A, B, D], STATUSES).join() === "todo,doing,done");
check("a status the settings lack gets its own column, after them", boardColumns([A, C], STATUSES).join() === "todo,doing,done,review");
check("(none) comes first, only when a card has no status", boardColumns([A, E], STATUSES)[0] === null && boardColumns([A, C], STATUSES)[0] !== null);

// ── people ──
const people = (list) => list.map(([p, ts]) => `${p}:${ts.map((t) => t.name).join("+")}`).join(" | ");
check("one entry per person, by name; a link and a name are one person", people(byPerson([A, B, C, D], [], "Unassigned")) === "Dana:A+D | Eli:B | Noa:C");
check("me first, Unassigned last, idle people included", people(byPerson([A, E, D], ["Eli"], "Unassigned", "Eli")) === "Eli: | Dana:A+D | Unassigned:E");
check("a shared task shows under each of its people once", people(byPerson([task({ name: "S", assignees: ["Dana", "[[Dana]]", "Eli"] })], [], "Unassigned")) === "Dana:S | Eli:S");

// ── when a card sits on the board (from the note's dates only) ──
const TODAY = 20000;
const day = (n) => new Date((TODAY + n) * 86_400_000).toISOString().slice(0, 10);
check("work done and due within two weeks is now", boardWhen(task({ name: "x", end: day(-3) }), true, TODAY - 14, TODAY + 14) === "now");
check("work done and due earlier is older", boardWhen(task({ name: "x", end: day(-20) }), true, TODAY - 14, TODAY + 14) === "older");
check("undated finished work is older", boardWhen(task({ name: "x" }), true, TODAY - 14, TODAY + 14) === "older");
check("during a sprint, Done holds what was finished since it began", boardWhen(task({ name: "x", completed: day(-3) }), true, TODAY - 2, TODAY + 8) === "older" && boardWhen(task({ name: "x", completed: day(-2) }), true, TODAY - 2, TODAY + 8) === "now");
check("during a sprint, To do folds what starts after it ends", boardWhen(task({ name: "x", start: day(9) }), false, TODAY - 2, TODAY + 8) === "later" && boardWhen(task({ name: "x", start: day(8) }), false, TODAY - 2, TODAY + 8) === "now");
check("work finished recently counts by its completion day, not its old due date", boardWhen(task({ name: "x", end: day(-30), completed: day(-1) }), true, TODAY - 14, TODAY + 14) === "now");
check("open work starting within two weeks is now", boardWhen(task({ name: "x", start: day(10), end: day(12) }), false, TODAY - 14, TODAY + 14) === "now");
check("open work starting later is later", boardWhen(task({ name: "x", start: day(30), end: day(40) }), false, TODAY - 14, TODAY + 14) === "later");
check("open undated or overdue work is now", boardWhen(task({ name: "x" }), false, TODAY - 14, TODAY + 14) === "now" && boardWhen(task({ name: "x", start: day(-40), end: day(-30) }), false, TODAY - 14, TODAY + 14) === "now");

// ── the report's sections (each task in one only) ──
const REP = [...STATUSES, { id: "hold", label: "Blocked", color: "#f00", group: "deferred" }, { id: "drop", label: "Cancelled", color: "#999", group: "cancelled" }];
const rep = reportSections([
  task({ name: "late", status: "doing", end: day(-1) }), // flagged
  task({ name: "held", status: "hold" }), // blocked (flagged)
  task({ name: "run", status: "doing" }),
  task({ name: "soon", status: "todo", start: day(3) }),
  task({ name: "first", status: "todo", start: day(1) }),
  task({ name: "undated", status: "todo" }),
  task({ name: "far", status: "todo", start: day(30) }), // after the window
  task({ name: "won", status: "done", completed: day(-2) }),
  task({ name: "old", status: "done", completed: day(-20) }), // before the window
  task({ name: "dropped", status: "drop" }),
], REP, ["todo"], (t) => t.name === "late" || t.status === "hold", TODAY - 14, TODAY + 14);
const nm = (list) => list.map((t) => t.name).join();
check("report: flagged open work needs attention, and only there", nm(rep.attention) === "late,held" && !nm(rep.now).includes("late"));
check("report: now is started work; next is not-started work by start, undated last, within the window", nm(rep.now) === "run" && nm(rep.next) === "first,soon,undated");
check("report: done holds what was finished within the window; cancelled work is left out", nm(rep.done) === "won" && ![...rep.attention, ...rep.now, ...rep.next, ...rep.done].some((t) => t.name === "dropped"));

// ── sprint notes ──
check("#sprint and #sprint/12 are sprint notes, in any case", isSprint(task({ name: "S", tags: ["sprint"] })) && isSprint(task({ name: "S", tags: ["Sprint/12"] })));
check("#sprints and #sprint-planning are not", !isSprint(task({ name: "S", tags: ["sprints"] })) && !isSprint(task({ name: "S", tags: ["sprint-planning"] })));
check("the Hebrew tag counts too: #ספרינט and #ספרינט/12, not #ספרינטים", isSprint(task({ name: "S", tags: ["ספרינט"] })) && isSprint(task({ name: "S", tags: ["ספרינט/12"] })) && !isSprint(task({ name: "S", tags: ["ספרינטים"] })));
check("what the board read decides: a mission whose step is tagged #sprint/12 stays a mission", !isSprint(task({ name: "M", tags: ["sprint/12"], sprint: false })));

// ── what a mission's card shows ──
{
  const coworker = cardParts("team", true, false);
  check("a coworker's People card shows its one line and the link to your work: no dated update, age, count, flag or quiet mark", [...coworker].sort().join() === "line,linked");
  const own = cardParts("team", false, false);
  const lead = cardParts("team", false, true);
  check("your own People card keeps the newest update and its flags, without the team lead's quiet mark", own.has("update") && own.has("flags") && own.has("count") && !own.has("quiet"));
  check("the team lead's People cards keep the update and add the quiet mark", lead.has("update") && lead.has("quiet"));
  check("a Board card shows what was done since the stand-up instead of the update", cardParts("board", false, false).has("fresh") && !cardParts("board", false, false).has("update"));
}

// ── the quiet mark: a work week without news, and not before this computer has known the mission for one ──
{
  const day = (s) => Math.round(Date.parse(`${s}T00:00:00Z`) / 86400000);
  const cal = { off: [5, 6] }; // Sunday to Thursday
  const today = day("2026-12-10"); // a Thursday
  const plain = ["2026-11-16", "2026-11-20"]; // a plain note: started 16 Nov, its last dated update 20 Nov
  check("a plain-note mission first seen here today stays quiet, however old its dates", quietSince(plain, "2026-12-10", today, cal, 5) === undefined);
  check("it stays quiet through its first five workdays here (first seen Sunday, Thursday is the fourth after)", quietSince(plain, "2026-12-06", today, cal, 5) === undefined);
  check("without a first-seen day it stays quiet", quietSince(plain, undefined, today, cal, 5) === undefined);
  const after = quietSince(plain, "2026-12-03", today, cal, 5);
  check("after five workdays here, a plain note counts from its own last update, not from the first sight", after?.last === "2026-11-20" && after?.days === 15);
  check("recent news keeps it quiet", quietSince(["2026-11-16", "2026-12-08"], "2026-12-03", today, cal, 5) === undefined);
  const board = quietSince(["2026-11-16", "2026-12-03"], "2026-12-03", today, cal, 5);
  check("a board counts from the day this computer started keeping its steps, when they haven't changed since", board?.last === "2026-12-03" && board?.days === 5);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
