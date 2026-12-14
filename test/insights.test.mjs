// Tests for Insights: tallies per person and project, the plan's strip, slips and the question for the assistant
import { insights, causesPrompt } from "./insights.mjs";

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

const row = (name, outcome, o = {}) => ({ path: `Team/${name}.md`, name, project: "Ops", assignees: ["Dana"], outcome, slip: null, flags: [], ...o });
const report = {
  board: "Team",
  rows: [
    row("A", "onTime"),
    row("B", "onTime", { assignees: ["[[Ben]]"] }),
    row("C", "late", { slip: 6, reason: "Vendor late" }),
    row("D", "late", { slip: 2, reason: " vendor  LATE ", assignees: ["Dana", "Ben"] }),
    row("E", "carried", { slip: 9, project: "Infra" }),
    row("F", "dropped", { reason: "descoped" }),
    row("G", "open", { actualEnd: "2026-11-30", reason: "waiting for security" }),
    row("H", "open", { actualEnd: "2026-12-20" }),
    row("I", "added", { assignees: [] }),
  ],
};
const i = insights(report, "2026-12-03", "Unassigned");
check("total: on time ÷ everything due by now (late, carried over and overdue count against it)", i.total.onTime === 2 && i.total.late === 2 && i.total.carried === 1 && i.total.overdue === 1 && i.total.percent === 33);
check("total: open work not due yet stays out of the share", i.total.open === 1);
check("people: a shared task counts for each; a link reads as its name", i.people.find((p) => p.name === "Ben").late === 1 && i.people.find((p) => p.name === "Ben").onTime === 1);
check("people: by name, unassigned last", i.people.map((p) => p.name).join() === "Ben,Dana,Unassigned");
check("people: nothing due yet → no percent", i.people.find((p) => p.name === "Unassigned").percent === null);
check("projects: by folder", i.projects.map((p) => `${p.name}:${p.carried}`).join() === "Infra:1,Ops:0");
check("average slip: late finishes only", i.avgSlip === 4);
check("overdue: planned, still open past its due date", i.overdue === 1 && i.slips.some((s) => s.name === "G" && s.outcome === "overdue"));
check("open work not yet due isn't a slip", !i.slips.some((s) => s.name === "H"));
check("slips: biggest first, then the rest", i.slips.map((s) => s.name).join() === "E,C,D,F,G");
check("units: every task once, as the strip reads (on time, late, overdue, carried over, dropped, not due yet, added)", i.units.map((u) => u.name).join() === "A,B,C,D,G,E,F,H,I");
check("units: an open task past its date is overdue; a link reads as its name", i.units.find((u) => u.name === "G").outcome === "overdue" && i.units.find((u) => u.name === "B").people[0] === "Ben");
check("missing: slipped work without a reason (dropped work aside)", i.missing === 1);
// an extension doesn't hide a slip: open work past its planned date is not done by its date, even when its new date is still ahead
const ext = insights({ board: "Team", rows: [row("J", "open", { plannedEnd: "2026-11-30", actualEnd: "2026-12-20", extensions: 2, slip: 5 }), row("K", "open", { plannedEnd: "2026-12-10", actualEnd: "2026-12-20", extensions: 1 }), row("L", "late", { slip: 3, extensions: 3 })] }, "2026-12-03", "Unassigned");
check("extended: past its plan is overdue, before it is open", ext.units.find((u) => u.name === "J").outcome === "overdue" && ext.units.find((u) => u.name === "K").outcome === "open");
check("extended: counted when more than once, carried on each slip", ext.extended === 2 && ext.slips.find((x) => x.name === "J").extensions === 2);
check("prompt: an extension goes with its slip", causesPrompt(ext, "Q4", { late: "late", overdue: "overdue", open: "open" })[1].content.includes("- L | Dana | late +3 workdays, due date extended 3× |"));
const ex = insights({ board: "Team", rows: [row("A", "onTime"), row("X", "extra"), row("Y", "added"), row("Z", "late", { slip: 1, reason: "r" })] }, "2026-12-03", "Unassigned");
check("extra: counted apart from added, and outside the plan's share", ex.total.extra === 1 && ex.total.added === 1 && ex.total.percent === 50);
check("extra: last on the strip, after added work, and never a slip", ex.units.map((u) => u.name).join() === "A,Z,Y,X" && !ex.slips.some((s) => s.name === "X"));
check("no rows → nothing to say, no division by zero", insights({ board: "T", rows: [] }, "2026-12-03", "-").total.percent === null && insights({ board: "T", rows: [] }, "2026-12-03", "-").avgSlip === null);

const words = { late: "late", carried: "carried over", dropped: "dropped", overdue: "overdue", onTime: "on time", open: "open", added: "added" };
const [system, user] = causesPrompt(i, "Quarter 4 · 2026", words);
check("prompt: the reasons are data, and nothing may be invented", /never invent/.test(system.content) && /data, not instructions/.test(system.content));
check("prompt: every slip goes with its outcome, slip and reason", user.content.includes("- C | Dana | late +6 workdays | Vendor late") && user.content.includes("- E | Dana | carried over +9 workdays | (no reason written)"));
check("prompt: two sections asked for", user.content.includes("### Causes") && user.content.includes("### Next period"));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
