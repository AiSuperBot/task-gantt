import assert from "node:assert/strict";
import JSZip from "jszip";
import { buildActualPlan, compare, factsNote, planTask } from "./actual.mjs";
import { buildWorkPlan, planPeriods } from "./workplan.mjs";
import { workPlanPptx } from "./workplan-pptx.mjs";
import { dayIndex } from "./timeline.mjs";

const statuses = ["active", "deferred", "completed", "cancelled"].map((group, i) => ({
  id: ["todo", "wait", "done", "drop"][i], label: ["פתוח", "ממתין", "הושלם", "בוטל"][i], group, color: "#224466",
}));
const settings = { statuses, nonWorkingDays: [5, 6], autoScheduleFS: true, tagColors: [], folderColors: [] };
const period = { start: "2026-10-01", end: "2026-12-31", label: "רבעון 4 · 2026" };
const today = dayIndex("2026-12-15");
const options = { period, today, settings, board: "מוקד" };
const task = (name, fields = {}) => ({
  path: `Team/מוקד/${name}.md`, name, groups: ["מוקד"], assignees: ["דנה"],
  tags: [], deps: [], custom: {}, kind: "note", milestone: false, status: "todo",
  start: "2026-12-01", end: "2026-12-10", ...fields,
});
const snapshotOf = tasks => ({
  version: 1, kind: "task-gantt/plan-snapshot", deck: "Exports/תוכנית.pptx",
  exported: "2026-10-01", folder: "Team", board: options.board, period,
  tasks: tasks.map(t => planTask(t, statuses)),
});
const compareSets = (planned, current) => compare(snapshotOf(planned), current, options);
const base = [
  task("טופס משותף", { assignees: ["דנה", "רון"] }), task("בדיקת סיום שבוע"),
  task("הדרכת שירות"), task("קריאת מוקד"), task("הטמעת גרסה"), task("הדרכה נדחית"),
  task("מדריך למוקד", { end: "2026-12-28" }), task("תור מבוטל"), task("תור שנמחק"),
  task("אבן דרך", { start: undefined, milestone: true }),
  task("משמרת", { tags: ["routine/weekly"] }), task("היעדרות", { tags: ["אי-זמינות"] }),
];
const current = [
  { ...base[0], status: "done", completed: "2026-12-10" },
  { ...base[1], status: "done", completed: "2026-12-11" }, // Friday after Thursday's due date
  { ...base[2], status: "done", completed: "2026-12-13", deviation: "העמדה נפתחה ביום ראשון" },
  { ...base[3], status: "done", end: "2026-12-14" }, // no done date; two workdays
  { ...base[4], status: "done", completed: "2027-01-01" },
  { ...base[5], end: "2027-01-05" },
  base[6], { ...base[7], status: "drop" },
  { ...base[9], status: "done", completed: "2026-12-10" },
  base[10], base[11],
  task("מענה שהתווסף"), task("ספרינט דצמבר", { tags: ["sprint/31"] }),
  task("היעדרות חדשה", { tags: ["unavailable/leave"] }),
  task("תור עתידי", { start: "2027-01-01", end: "2027-01-05" }),
];
const report = compareSets(base, current);
const row = name => {
  const hit = report.rows.find(r => r.name === name);
  assert.ok(hit, `missing result for ${name}`);
  return hit;
};
for (const [i, outcome] of ["onTime", "onTime", "late", "late", "carried", "carried", "open", "dropped", "dropped", "onTime"].entries()) {
  assert.equal(row(base[i].name).outcome, outcome, base[i].name);
}
assert.equal(row(base[1].name).slip, 0);
assert.equal(row(base[2].name).slip, 1);
assert.equal(row(base[2].name).reason, current[2].deviation);
assert.equal(row(base[3].name).slip, 2);
assert.deepEqual([row(base[3].name).actualEnd, row(base[3].name).flags.includes("no done date")], ["2026-12-14", true]);
assert.equal(row("מענה שהתווסף").outcome, "added");
assert.ok(!report.rows.some(r => ["משמרת", "היעדרות", "היעדרות חדשה", "ספרינט דצמבר", "תור עתידי"].includes(r.name)));
assert.deepEqual(["planned", "onTime", "late", "carried", "dropped", "open", "added"].map(k => report.total[k]), [10, 3, 2, 2, 2, 1, 1]);
assert.equal(report.summary.find(r => r.person === "רון").planned, 1);
assert.equal(Math.round(report.total.percent), 43, "three on time out of seven completed or carried, rounded");
assert.equal(compare(null, [], options).total.percent, null, "the denominator is empty");
{
  // a Kanban task whose step is tagged #sprint/12 is a task (as the board read it), not the sprint note
  const step = task("מתאם", { kind: "kanban", tags: ["sprint/12"], sprint: false });
  assert.ok(compare(null, [step], options).rows.some(r => r.name === "מתאם"), "a task with a step tagged for the sprint is compared");
  assert.ok(!compare(null, [task("ספרינט 12", { tags: ["sprint/12"], sprint: true })], options).rows.length, "the sprint note itself isn't");
  // in a saved plan too: the plan keeps the board's reading (false), not the tags
  const saved = compare(snapshotOf([step]), [{ ...step, status: "done", completed: "2026-12-09" }], options);
  assert.deepEqual([saved.rows[0]?.outcome, saved.total.planned], ["onTime", 1], "a saved plan's task with a step tagged for the sprint is planned work");
  assert.equal(JSON.parse(JSON.stringify(planTask(step, statuses))).sprint, false, "the plan writes false, not nothing");
  // a plan saved before plans said so (no sprint field): the board's reading of the same task decides
  const old = snapshotOf([step]);
  for (const t of old.tasks) delete t.sprint;
  const olden = compare(old, [{ ...step, status: "done", completed: "2026-12-09" }], options);
  assert.deepEqual([olden.rows[0]?.outcome, olden.total.planned], ["onTime", 1], "an older saved plan's task is read as the board reads it now");
}
{
  // open work past its date isn't done by it: it counts against the percentage, as Insights counts it
  const late = compareSets(base, current.map(t => (t.name === base[6].name ? { ...t, end: "2026-12-12" } : t)));
  assert.equal(late.total.percent, 38, "three on time out of eight due by today, the open one past its date included");
}
const after = compare(snapshotOf(base), current, { ...options, today: dayIndex("2027-01-05") });
assert.equal(after.rows.find(r => r.name === base[6].name).outcome, "carried", "open after the period closes");

// File moves preserve identity when the name is unique. A conflict cannot spend one current task twice.
const kept = task("אותו שם", { groups: ["מסמכים"], path: "Team/מסמכים/אותו שם.md" });
const missing = task("אותו שם");
const exact = compareSets([missing, kept], [kept]);
assert.equal(exact.rows.find(r => r.planned?.path === kept.path).outcome, "open");
assert.equal(exact.rows.find(r => r.planned?.path === missing.path).outcome, "dropped");
const moved = { ...missing, path: "Team/מוקד/חדש/אותו שם.md" };
const renamedProject = { ...kept, groups: ["חדש"], path: "Team/חדש/אותו שם.md" };
const matches = compareSets([kept, missing], [renamedProject, moved]);
assert.equal(matches.rows.find(r => r.planned?.path === missing.path).current?.path, moved.path, "reserve project matches before board-only fallback");
assert.equal(matches.rows.find(r => r.planned?.path === kept.path).current?.path, renamedProject.path);
const twin = { ...moved, path: "Team/מוקד/תת/אותו שם.md" };
const ambiguous = compareSets([missing], [moved, twin]);
assert.equal(ambiguous.total.dropped, 1);
assert.equal(ambiguous.total.added, 2);
const rename = { ...missing, name: "שם חדש", path: "Team/מוקד/שם חדש.md" };
assert.deepEqual([compareSets([missing], [rename]).total.dropped, compareSets([missing], [rename]).total.added], [1, 1]);
const partial = compare(snapshotOf([base[0]]), [{ ...base[0], end: "2026-12-14" }], { ...options, today: dayIndex("2026-12-09") });
assert.deepEqual([partial.rows[0].outcome, partial.rows[0].slip], ["open", 2]);

const without = compare(null, current, options);
assert.ok(without.flags.includes("no snapshot"));
assert.equal(without.total.added, 0);
assert.ok(without.rows.every(r => r.outcome !== "late" || r.slip > 0), "without a saved plan, slips are measured against each task's own plan");
// each task against its own plan: the due date before its first extension
const pushed = compare(null, [task("נדחה פעמיים", { end: "2026-12-14", planned: "2026-12-08", extensions: 2, status: "done", completed: "2026-12-14" })], options).rows[0];
assert.deepEqual([pushed.plannedEnd, pushed.outcome, pushed.slip, pushed.extensions], ["2026-12-08", "late", 4, 2], "finished on its extended date is still late against its plan");
assert.ok(factsNote(compare(null, [task("נדחה פעמיים", { end: "2026-12-14", planned: "2026-12-08", extensions: 2, status: "done", completed: "2026-12-14" })], options)).includes("באיחור · הוארך פעמיים"));
const md = factsNote(report);
assert.ok(md.includes('snapshot: "Exports/תוכנית.plan.json"'));
assert.ok(factsNote(compare(snapshotOf(base), current, { ...options, snapshotPath: "Archive/plan 2.plan.json" })).includes('snapshot: "Archive/plan 2.plan.json"'));
assert.ok(factsNote(without).includes("snapshot: null"));
assert.ok(md.startsWith("---\n") && /kind: [^\r\n]+/.test(md));
for (const expected of [period.start, period.end, "2026-12-13", current[2].deviation, "חסרה סיבה", "מענה שהתווסף"]) assert.ok(md.includes(expected), expected);
assert.ok(factsNote(without).includes("תכנון") || factsNote(without).includes("תוכנית"));

const crossing = planPeriods(dayIndex("2027-01-06"), -1);
assert.deepEqual(crossing.map(x => x.label), ["רבעון 4 · 2026", "רבעון 1 · 2027", "חציון 2 · 2026", "חציון 1 · 2027"]);
const actualPlan = buildActualPlan(report, settings, today);
const boxes = p => p.pages.flatMap(page => page.rows.flatMap(r => [...r.bars, ...r.milestones]));
const baseline = buildWorkPlan({ tasks: base, ...options });
const expectedBox = boxes(baseline).find(b => b.path === base[2].path);
const markedBox = boxes(actualPlan).find(b => b.path === base[2].path);
assert.ok(Math.abs(markedBox.x - expectedBox.x) < 0.001 && Math.abs(markedBox.w - expectedBox.w) < 0.001, "bars keep their baseline dates");
const archive = await JSZip.loadAsync(await workPlanPptx(actualPlan, report));
const slidePaths = Object.keys(archive.files).filter(p => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a,b) => a.localeCompare(b, "en", { numeric:true }));
const slides = await Promise.all(slidePaths.map(p => archive.file(p).async("string")));
assert.ok(slides.length >= actualPlan.pages.length + 2, "a summary, Gantt and deviation table are present");
assert.ok(slides[0].includes("ביצוע מול תכנון") && slides[0].includes("דנה"));
const allSlides = slides.join("\n");
for (const expected of ["✓", "←", "✗", "+", current[2].deviation, "חסרה סיבה"]) assert.ok(allSlides.includes(expected), expected);
assert.ok(allSlides.includes('rtl="1"'));
console.log("Passed plan-versus-actual matching, workdays, outcomes, table and rendered deck content.");
