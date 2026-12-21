import assert from "node:assert/strict";
import JSZip from "jszip";
import { addRename, buildActualPlan, compare, factsNote, followRenames, planTask, readRenames, reportTables, summaryCaption } from "./actual.mjs";
import { buildWorkPlan, periodFile, planPeriods } from "./workplan.mjs";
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
// a task with only a start date has no due date (its end is copied from the start): finished after its start it is on time, open it is never past due
const startOnly = (fields = {}) => task("Start only", { end: "2026-12-01", endFilled: true, ...fields });
const finishedLater = startOnly({ status: "done", completed: "2026-12-03" });
assert.deepEqual([compare(null, [finishedLater], options).rows[0].outcome, compare(null, [finishedLater], options).rows[0].slip, compareSets([startOnly()], [finishedLater]).rows[0].outcome],
  ["onTime", null, "onTime"], "a task with only a start date is never late, with or without a saved plan");
assert.equal(compare(null, [startOnly()], options).total.pastDue, 0, "a task with only a start date is never past due");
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
assert.equal(slides.length, actualPlan.pages.length + 2, "no slide for work done outside the plan when there is none");
assert.ok(slides[0].includes("רבעון 4 · 2026 · תוכנית מיום 2026-10-01"), "the summary names the period and the plan's date");

{
  // work finished in the period that the plan didn't have: a recorded done date in the period, whatever its dates
  const planned = task("מתוכנן");
  const cur = [
    { ...planned, status: "done", completed: "2026-12-09" },
    task("בלי תאריכים", { start: undefined, end: undefined, status: "done", completed: "2026-11-03" }),
    task("תאריכים ברבעון קודם", { start: "2026-08-02", end: "2026-08-20", status: "done", completed: "2026-10-04" }),
    task("משותף", { assignees: ["דנה", "רון"], status: "done", completed: "2026-12-02" }),
    task("בלי תאריך סיום", { status: "done" }), // finished with no recorded date: added, flagged
    task("בלי תאריך סיום מחוץ", { start: "2026-08-02", end: "2026-08-20", status: "done" }), // nothing in the period
    task("הושלם אחרי התקופה", { end: "2026-12-30", status: "done", completed: "2027-01-03" }),
    task("הושלם לפני התקופה", { start: "2026-08-02", end: "2026-08-20", status: "done", completed: "2026-09-30" }),
    task("נוסף פתוח"),
    task("בוטל", { status: "drop", completed: "2026-11-01" }),
  ];
  const r = compareSets([planned], cur);
  const by = n => r.rows.find(x => x.name === n)?.outcome;
  assert.deepEqual(["בלי תאריכים", "תאריכים ברבעון קודם", "משותף", "בלי תאריך סיום", "הושלם אחרי התקופה", "נוסף פתוח"].map(by), ["extra", "extra", "extra", "added", "added", "added"]);
  assert.deepEqual(["בלי תאריך סיום מחוץ", "הושלם לפני התקופה", "בוטל"].map(by), [undefined, undefined, undefined], "nothing of it in the period, or cancelled");
  assert.ok(r.rows.find(x => x.name === "בלי תאריך סיום").flags.includes("no done date"));
  assert.deepEqual([r.total.extra, r.total.added, r.total.planned, r.total.onTime, r.total.percent], [3, 3, 1, 1, 100], "a shared task counts once in the total; the plan's % is the plan's alone");
  assert.deepEqual(["דנה", "רון"].map(p => r.summary.find(s => s.person === p).extra), [3, 1], "and once for each of its people");
  const tables = reportTables(r);
  assert.deepEqual(tables.summary[0].slice(-3), ["נוסף", "בוצע ולא תוכנן", "אחוז בזמן"]);
  assert.ok(tables.summary[0].includes("ירד מהתוכנית"));
  assert.ok(!tables.deviations.some(row => ["בלי תאריכים", "תאריכים ברבעון קודם", "משותף"].includes(row[0])), "finished extra work isn't repeated as a deviation");
  assert.equal(tables.deviations.find(row => row[0] === "נוסף פתוח")[6], "—", "added work has no slip to explain");
  assert.equal(tables.deviations.find(row => row[0] === "בלי תאריך סיום")[5], "נוסף (חסר תאריך סיום)");
  assert.deepEqual(tables.extra, [["משימה", "אחראי", "תאריך סיום"], ["תאריכים ברבעון קודם", "דנה", "2026-10-04"], ["בלי תאריכים", "דנה", "2026-11-03"], ["משותף", "דנה, רון", "2026-12-02"]]);
  const facts = factsNote(r);
  for (const expected of ["period_start: 2026-10-01", "period_end: 2026-12-31", "plan_date: 2026-10-01", 'board: "מוקד"', "## בוצע ולא תוכנן", "| משותף | דנה, רון | 2026-12-02 |"]) assert.ok(facts.includes(expected), expected);
  assert.ok(!factsNote(compareSets([planned], [cur[0]])).includes("## בוצע ולא תוכנן"), "no section when there is none");
  // on the Gantt: at its dates when they are in the period, else on the day it was finished
  const drawn = boxes(buildActualPlan(r, settings, today)).map(b => b.path);
  for (const n of ["בלי תאריכים", "תאריכים ברבעון קודם", "משותף"]) assert.ok(drawn.includes(cur.find(t => t.name === n).path), n);
  const deck = await JSZip.loadAsync(await workPlanPptx(buildActualPlan(r, settings, today), r));
  const pages = Object.keys(deck.files).filter(p => /^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
  const last = await deck.file(pages[pages.length - 1]).async("string");
  assert.ok(last.includes("בוצע ולא תוכנן") && last.includes("תאריכים ברבעון קודם") && last.includes("2026-10-04"), "its own slide, last");
  const cell = last.slice(0, last.indexOf("<a:t>דנה, רון</a:t>"));
  assert.ok(cell.slice(cell.lastIndexOf("<a:rPr")).includes('lang="he-IL"'), "a Hebrew cell says so, or PowerPoint puts its comma on the wrong side");
  // without a saved plan nothing is known to be outside it: no such work, no dropped or added columns, and the deck says why
  const none = compare(null, cur, options);
  assert.ok(!none.rows.some(x => x.outcome === "extra" || x.outcome === "added" || x.outcome === "dropped"));
  assert.ok(!["ירד מהתוכנית", "נוסף", "בוצע ולא תוכנן"].some(k => reportTables(none).summary[0].includes(k)));
  assert.ok(summaryCaption(none).startsWith("רבעון 4 · 2026 · התוכנית המקורית אינה זמינה") && summaryCaption(none).includes("אי אפשר לזהות בוודאות עבודה שלא תוכננה"));
  assert.ok(factsNote(none).includes("plan_date: null") && factsNote(none).includes("התוכנית המקורית אינה זמינה"));
  assert.deepEqual(reportTables(none).extra.length, 1);
}
{
  // a planned task renamed after the plan was saved is the same task (this computer saw the rename); one renamed before isn't moved again
  const old = task("שם ישן");
  const renamed = { ...old, name: "שם חדש", path: "Team/מוקד/שם חדש.md", status: "done", completed: "2026-12-09" };
  const seen = compare(snapshotOf([old]), [renamed], { ...options, renames: [{ from: old.path, to: renamed.path, at: "2026-11-01T08:00:00.000Z" }] });
  assert.deepEqual(seen.rows.map(x => [x.outcome, x.match]), [["onTime", "renamed"]]);
  assert.ok(!factsNote(seen).includes("התאמות לא ודאיות") && factsNote(seen).includes(old.path + " · בזמן · דנה · הושלם 2026-12-09 · " + renamed.path), "a known rename is certain, and its new path is given");
  const earlier = compare(snapshotOf([old]), [renamed], { ...options, renames: [{ from: old.path, to: renamed.path, at: "2026-09-01T08:00:00.000Z" }] });
  assert.deepEqual(earlier.rows.map(x => x.outcome), ["dropped", "extra"], "a rename before the plan was saved isn't applied");
  // a folder's rename moves what is under it, and renames follow one another
  const chain = [{ from: "Team/מוקד/תת", to: "Team/מוקד/אחר", at: "2026-11-01T00:00:00.000Z" }, { from: "Team/מוקד/אחר/משימה.md", to: "Team/מוקד/אחר/משימה 2.md", at: "2026-11-02T00:00:00.000Z" }];
  assert.equal(followRenames("Team/מוקד/תת/משימה.md", chain, "2026-10-01"), "Team/מוקד/אחר/משימה 2.md");
  assert.equal(followRenames("Team/מוקד/תתים/משימה.md", chain, "2026-10-01"), "Team/מוקד/תתים/משימה.md", "a folder whose name only starts the same stays");
  // found by its name alone: matched, and flagged for the lead to check
  const elsewhere = { ...old, groups: ["אחר"], path: "Team/אחר/שם ישן.md" };
  const guessed = compareSets([old], [elsewhere]);
  assert.deepEqual(guessed.rows.map(x => x.match), ["name"]);
  assert.ok(factsNote(guessed).includes("## התאמות לא ודאיות\n- " + old.path + " → " + elsewhere.path));
  assert.deepEqual(compareSets([old], [old]).rows.map(x => x.match), ["path"]);
  assert.deepEqual(readRenames([{ from: "a", to: "b", at: "x" }, { from: 1 }, null]), [{ from: "a", to: "b", at: "x" }]);
  assert.deepEqual(readRenames("junk"), []);
}
{
  // a folder's rename is kept once, whatever Obsidian reports under it (folders too); a later move that only looks like it is kept
  const at = "2026-12-14T08:00:01.000Z", later = "2026-12-14T09:00:00.000Z";
  let list = [];
  for (const [from, to] of [["Team", "T2"], ["Team/P1", "T2/P1"], ["Team/x.md", "T2/x.md"], ["Team/P1/late.md", "T2/P1/late.md"]]) list = addRename(list, from, to, at);
  assert.deepEqual(list.map(r => r.from), ["Team"]);
  assert.equal(addRename(addRename([], "A", "B", at), "A/x.md", "B/x.md", later).length, 2);
  assert.equal(addRename(Array.from({ length: 2000 }, (_, i) => ({ from: "a" + i, to: "b" + i, at })), "c", "d", later).length, 2000, "the latest 2000");
  // the plan's גרסה was deleted and גרסה 2 renamed onto its path: the note there now is גרסה 2, and גרסה is gone
  const v1 = task("גרסה"), v2 = task("גרסה 2");
  const swapped = compare(snapshotOf([v1, v2]), [{ ...v2, name: "גרסה", path: v1.path }], { ...options, renames: [{ from: v2.path, to: v1.path, at: later }] });
  assert.deepEqual(swapped.rows.map(x => [x.name, x.outcome, x.match]), [["גרסה", "dropped", undefined], ["גרסה 2", "open", "renamed"]]);
  // a task renamed since the plan and a new one at its old path: each keeps its own mark on the Gantt
  const report = task("דוח");
  const renamedReport = { ...report, name: "דוח ישן", path: "Team/מוקד/דוח ישן.md", status: "done", completed: "2026-12-09" };
  const both = compare(snapshotOf([report]), [renamedReport, { ...report, status: "done", completed: "2026-12-11" }], { ...options, renames: [{ from: report.path, to: renamedReport.path, at: later }] });
  assert.deepEqual(both.rows.map(x => x.outcome), ["onTime", "extra"]);
  const legend = buildActualPlan(both, settings, today).legend.map(l => l.text);
  assert.ok(legend.includes("✓ בזמן") && legend.includes("+✓ בוצע ולא תוכנן"), "both marks reach the legend");
  // work outside the plan finished before the period began isn't this period's
  assert.ok(!compareSets([task("מתוכנן")], [task("הושלם מוקדם", { status: "done", completed: "2026-09-20" })]).rows.some(x => x.name === "הושלם מוקדם"));
}
// file names tell a quarter from a half that starts the same month
const july = planPeriods(dayIndex("2026-07-10"));
assert.deepEqual([periodFile(july[0]), periodFile(july[2])], ["רבעון 3 2026", "חציון 2 2026"]);
console.log("Passed plan-versus-actual matching, workdays, outcomes, table and rendered deck content.");
