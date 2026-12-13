import assert from "node:assert/strict";
import { boardData, factsText, runTool, taskFacts } from "./ai.mjs";
import { planTask, readSnapshot, snapshotText } from "./actual.mjs";
import { buildWorkPlan } from "./workplan.mjs";
import { dayIndex } from "./timeline.mjs";

const statuses = [
  { id: "doing", label: "בטיפול", color: "#336699", group: "active" },
  { id: "done", label: "הושלם", color: "#338844", group: "completed" },
  { id: "cancel", label: "בוטל", color: "#999999", group: "cancelled" },
];
const settings = { statuses, tagColors: [], folderColors: [] };
const task = (name, fields = {}) => ({
  path: `Team/שירות/${name}.md`, name, groups: ["שירות"], assignees: ["דנה"], deps: [],
  tags: [], kind: "note", custom: {}, milestone: false, status: "doing", ...fields,
});
const shared = task("טופס קבלה", {
  assignees: ["דנה", "אמיר"], tags: ["שירות/טופס"], start: "2026-12-03", end: "2026-12-09",
  status: "done", completed: "2026-12-09", deviation: "נדחה חלון הבדיקה",
});
const mile = task("חתימה", { parent: shared.path, end: "2026-12-15", milestone: true, deps: [{ path: shared.path, type: "FS" }] });
const period = { label: "רבעון 4 · 2026", start: "2026-10-01", end: "2026-12-31" };
const today = dayIndex("2026-12-10");
const all = [shared, mile, task("ביטול", { start: "2026-12-01", status: "cancel" }), task("ללא תאריך"), task("טיפול שוטף", { start: "2026-12-01", tags: ["routine"] }), task("תחילת ספרינט", { start: "2026-12-01", tags: ["sprint/3"] })];
const plan = buildWorkPlan({ tasks: all, settings, period, today, board: "שירות" });
const drawnPaths = plan.pages.flatMap(page => page.rows.flatMap(row => [...row.bars, ...row.milestones].map(shape => shape.path)));
assert.deepEqual(plan.tasks.map(t => t.path).sort(), [...new Set(drawnPaths)].sort(), "every drawn note is saved exactly once, including shared tasks and milestones");
assert.equal(drawnPaths.filter(path => path === shared.path).length, 2);
assert.ok(plan.tasks.some(t => t.path === mile.path));
const snapshot = {
  kind: "task-gantt/plan-snapshot", version: 1, board: "שירות", folder: "Team",
  period, exported: "2026-10-01", deck: "Exports/רבעון 4.pptx",
  tasks: plan.tasks.map(t => planTask(t, statuses)),
};
const serialized = snapshotText(snapshot);
const restored = readSnapshot(serialized);
assert.ok(restored, "a snapshot made by the deck exporter must be readable by the picker");
assert.deepEqual(restored, JSON.parse(serialized), "round trip preserves all public fields");
const written = restored.tasks.find(t => t.path === shared.path);
assert.deepEqual([written.name, written.project, written.assignees, written.status, written.statusGroup, written.start, written.end, written.milestone, written.tags],
  [shared.name, "שירות", ["דנה", "אמיר"], "הושלם", "completed", "2026-12-03", "2026-12-09", false, ["שירות/טופס"]]);
assert.equal(serialized.split("\n").filter(line => line.includes('"path"')).length, plan.tasks.length);
assert.equal(readSnapshot("broken JSON"), null);
for (const bad of [{ kind: "other" }, { version: 99 }, { period: { ...period, start: "broken" } }]) {
  assert.equal(readSnapshot(JSON.stringify({ ...restored, ...bad })), null);
}
assert.deepEqual(readSnapshot(JSON.stringify({ ...restored, tasks: [written, null, { name: "אין נתיב" }] })).tasks, [written]);

const source = "מטרה ברורה\n" + "ר".repeat(1300) + "סוף הפתק";
const board = {
  tasks: [shared, mile], statuses, folder: "Team", today, opts: { cal: { off: [5, 6] }, fs: true }, hebrew: true,
  sprint: { name: "שירות דצמבר", from: dayIndex("2026-12-06"), to: dayIndex("2026-12-17") },
  attention: t => t.path === mile.path ? ["בדיקת שירות"] : [],
  read: async () => "---\nprivate: metadata\n---\n" + source,
  modifiedDay: () => dayIndex("2026-12-03"),
};
const data = await boardData(board);
assert.equal(data.today, "2026-12-10");
assert.equal(data.iso_week, "2026-W50");
assert.deepEqual(data.next_workdays, ["2026-12-13", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"]);
assert.equal((await boardData({ ...board, today: dayIndex("2027-01-01") })).iso_week, "2026-W53", "an ISO week may belong to the previous year");
assert.ok(data.people.includes("דנה") && data.people.includes("אמיר") && data.projects.includes("שירות"));
assert.ok(data.statuses.some(s => s.group === "completed"));
assert.ok(JSON.stringify(data.sprint).includes("שירות דצמבר"));
const exported = data.tasks.find(t => t.path === shared.path);
assert.equal(exported.modified_workdays_ago, 5, "Friday and Saturday do not age the update");
assert.equal(exported.completed, "2026-12-09");
assert.equal(exported.deviation, shared.deviation);
assert.ok(exported.subtasks.includes(mile.name) && exported.waited_on_by.includes(mile.name));
assert.ok(exported.when && exported.tags.includes("שירות/טופס"));
assert.equal(exported.note, undefined, "finished work keeps its fields, not its note's text");
assert.equal(data.tasks.find(t => t.path === mile.path).note.replace(/…$/, ""), source.slice(0, 1200), "open work keeps the start of its note");
assert.equal((await taskFacts(board, shared)).note.replace(/…$/, ""), source.slice(0, 1200), "asked for by name, finished work's note is there");
assert.deepEqual(JSON.parse((await runTool("get_task", { task: shared.name }, board)).content), JSON.parse(JSON.stringify(await taskFacts(board, shared))));
assert.equal((await runTool("find_tasks", { text: shared.name }, board)).content.includes(shared.deviation), true);
const text = factsText(data);
assert.deepEqual(JSON.parse(text), JSON.parse(JSON.stringify(data)));
assert.equal(text.split("\n").filter(line => line.includes('"path"')).length, data.tasks.length, "one task per line");
assert.equal(text, factsText(await boardData({ ...board })), "same facts produce identical file bytes");
console.log("Passed plan snapshot, board calendar, task evidence and deterministic facts export.");
