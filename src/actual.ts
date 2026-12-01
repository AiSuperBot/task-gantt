import type { Task, StatusDef, StatusGroup } from "./types";
import { anchorEnd, anchorStart, statusGroupOf } from "./model";
import { dayIndex, dayToStr } from "./timeline";
import type { PlanPeriod } from "./workplan";

export interface PlanTask {
  path: string; name: string; project: string; assignees: string[];
  status: string; statusGroup: StatusGroup; start?: string; end?: string; milestone: boolean; tags: string[];
}
export interface Snapshot {
  kind: "task-gantt/plan-snapshot"; version: 1; board: string; folder: string; period: PlanPeriod;
  exported: string; deck: string; tasks: PlanTask[];
}
export function planTask(task: Task, statuses: StatusDef[]): PlanTask {
  return {
    path: task.path, name: task.name, project: task.groups[0] ?? "", assignees: [...task.assignees],
    status: statuses.find(s => s.id === task.status)?.label ?? task.status ?? "",
    statusGroup: statusGroupOf(statuses, task.status) ?? "active",
    start: anchorStart(task), end: anchorEnd(task), milestone: !!task.milestone, tags: [...task.tags],
  };
}
export function withTaskLines<T>(header: object, tasks: T[]): string {
  return JSON.stringify(header).slice(0, -1) + ',"tasks":[\n' + tasks.map(t => JSON.stringify(t)).join(",\n") + "\n]}\n";
}
export function snapshotText({ tasks, ...header }: Snapshot): string { return withTaskLines(header, tasks); }

const validDay = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d\d-\d\d$/.test(x) && dayToStr(dayIndex(x)) === x;
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === "string");
export function readSnapshot(text: string): Snapshot | null {
  let v: Partial<Snapshot>;
  try { v = JSON.parse(text); } catch { return null; }
  if (!v || v.kind !== "task-gantt/plan-snapshot" || v.version !== 1 || typeof v.board !== "string" || typeof v.folder !== "string" ||
      typeof v.deck !== "string" || typeof v.exported !== "string" || !Number.isFinite(Date.parse(v.exported)) ||
      !v.period || !validDay(v.period.start) || !validDay(v.period.end) || v.period.start > v.period.end || !v.period.label ||
      !Array.isArray(v.tasks)) return null;
  const seen = new Set<string>();
  const tasks = v.tasks.filter(t => {
    if (!t || typeof t.path !== "string" || !t.path || seen.has(t.path) || typeof t.name !== "string" || !t.name ||
        typeof t.project !== "string" || !strings(t.assignees) || !strings(t.tags) || typeof t.status !== "string" ||
        !["active","deferred","cancelled","completed"].includes(t.statusGroup) || typeof t.milestone !== "boolean" ||
        (!t.start && !t.end) || (t.start !== undefined && !validDay(t.start)) || (t.end !== undefined && !validDay(t.end))) return false;
    seen.add(t.path); return true;
  });
  return { ...v, tasks } as Snapshot;
}
