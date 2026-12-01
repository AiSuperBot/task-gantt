import type { Task, StatusDef, StatusGroup } from "./types";
import { anchorEnd, anchorStart, statusGroupOf } from "./model";
import { dayIndex, dayToStr } from "./timeline";
import { buildWorkPlan, type PlanPeriod } from "./workplan";
import type { GanttSettings } from "./settings";
import { workdaysBetween } from "./schedule";
import { linkLabel } from "./links";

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
      !v.period || !validDay(v.period.start) || !validDay(v.period.end) || v.period.start > v.period.end || typeof v.period.label !== "string" || !v.period.label ||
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

export type Outcome = "onTime" | "late" | "carried" | "dropped" | "open" | "added";
export const outcomes: Record<Outcome,string> = {onTime:"בזמן",late:"באיחור",carried:"הועבר",dropped:"ירד מהתוכנית",open:"פתוח",added:"נוסף"};
export const symbols: Record<Outcome,string> = {onTime:"✓",late:"✓",carried:"←",dropped:"✗",open:"○",added:"+"};
interface Settings extends Pick<GanttSettings,"statuses"|"tagColors"|"folderColors"|"nonWorkingDays"> {}
interface ActualRow {
  path:string; name:string; project:string; assignees:string[]; planned?:PlanTask; current?:Task;
  plannedEnd?:string; actualEnd?:string; outcome:Outcome; slip:number|null; reason?:string; flags:string[];
}
interface Summary extends Record<Outcome,number> { person:string; planned:number; percent:number|null }
export interface ActualReport {
  rows:ActualRow[]; summary:Summary[]; total:Summary; snapshot:Snapshot|null; snapshotPath?:string; period:PlanPeriod; board:string; flags:string[];
}
const ignored = (tags:string[]) => tags.some(t => /^(?:routine|שוטף|unavailable|אי-זמינות|sprint|ספרינט)(?:\/|$)/iu.test(t));
const inPeriod = (task:PlanTask, p:PlanPeriod) => !!(task.start || task.end) && (task.start ?? task.end!) <= p.end && (task.end ?? task.start!) >= p.start;

export function compare(snapshot: Snapshot|null, tasks: Task[], opts:{period:PlanPeriod;today:number;settings:Settings;board?:string;snapshotPath?:string}): ActualReport {
  const period=snapshot?.period ?? opts.period, cal={off:opts.settings.nonWorkingDays};
  const current=tasks.filter(t => !ignored(t.tags));
  const mapped=new Map(current.map(t => [t,planTask(t,opts.settings.statuses)]));
  const visible=current.filter(t=> inPeriod(mapped.get(t)!,period) && mapped.get(t)!.statusGroup!=="cancelled");
  const plans=snapshot ? snapshot.tasks.filter(t=>!ignored(t.tags)) : visible.map(t=>mapped.get(t)!);
  const matches=new Map<PlanTask,Task>(), used=new Set<Task>();
  // Reserve all stronger matches before trying weaker evidence. Ambiguous groups stay unmatched.
  for (const key of [(t:PlanTask)=>t.path,(t:PlanTask)=>JSON.stringify([t.project,t.name]),(t:PlanTask)=>t.name]) {
    const left=new Map<string,PlanTask[]>(), right=new Map<string,Task[]>();
    for(const p of plans) if(!matches.has(p)) { const k=key(p); const group=left.get(k) ?? []; group.push(p); left.set(k,group); }
    for(const t of current) if(!used.has(t)) { const k=key(mapped.get(t)!); const group=right.get(k) ?? []; group.push(t); right.set(k,group); }
    for(const [k,ps] of left) { const ts=right.get(k); if(ps.length===1 && ts?.length===1){matches.set(ps[0],ts[0]);used.add(ts[0]);} }
  }
  const rows:ActualRow[]=plans.map(p=>{
    const t=matches.get(p), group=t && mapped.get(t)!.statusGroup;
    const plannedEnd=p.end ?? p.start;
    const due=t && anchorEnd(t), actualEnd=group==="completed" ? t!.completed ?? due : due;
    const flags:string[]=[];
    if(group==="completed" && !t!.completed) flags.push("no done date");
    const date=group==="completed" ? actualEnd : actualEnd && actualEnd>dayToStr(opts.today) ? actualEnd : dayToStr(opts.today);
    const businessSlip = plannedEnd && date ? workdaysBetween(dayIndex(plannedEnd)+1,dayIndex(date),cal) : null;
    let outcome:Outcome;
    if(!t || group==="cancelled") outcome="dropped";
    else if(group==="completed" && actualEnd) outcome=actualEnd>period.end ? "carried" : businessSlip && businessSlip>0 ? "late" : "onTime";
    else if(dayToStr(opts.today)>period.end || (due && due>period.end)) outcome="carried";
    else outcome="open";
    return {path:p.path,name:p.name,project:p.project,assignees:p.assignees,planned:p,current:t,plannedEnd,actualEnd,
      outcome,slip:snapshot && outcome!=="dropped" ? businessSlip : null,reason:t?.deviation,flags};
  });
  if(snapshot) for(const t of visible) if(!used.has(t)){
    const p=mapped.get(t)!; rows.push({path:t.path,name:p.name,project:p.project,assignees:p.assignees,current:t,
      actualEnd:t.completed ?? p.end,outcome:"added",slip:null,reason:t.deviation,flags:[]});
  }
  const empty=(person:string):Summary=>({person,planned:0,onTime:0,late:0,carried:0,dropped:0,open:0,added:0,percent:null});
  const persons=new Map<string,Summary>(),total=empty("סה״כ");
  function count(s:Summary,r:ActualRow){s[r.outcome]++;if(r.planned)s.planned++;}
  for(const r of rows){
    count(total,r);
    for(const person of new Set(r.assignees.length?r.assignees.map(linkLabel):["ללא אחראי"])){
      const s=persons.get(person) ?? empty(person);count(s,r);persons.set(person,s);
    }
  }
  const summary=[...persons.values()].sort((a,b)=>a.person.localeCompare(b.person,"he"));
  for(const s of [...summary,total]){const d=s.onTime+s.late+s.carried;s.percent=d ? Math.round(100*s.onTime/d) : null;}
  return {period,board:opts.board??snapshot?.board??"",snapshot,snapshotPath:opts.snapshotPath,rows,summary,total,flags:snapshot?[]:["no snapshot"]};
}
export function buildActualPlan(r:ActualReport,settings:Settings,today:number) {
  const marks=new Map<string,Outcome>();
  const tasks=r.rows.map(row=>{
    const p=row.planned ?? planTask(row.current!,settings.statuses);
    marks.set(p.path,row.outcome);
    return {path:p.path,name:p.name,groups:[p.project],assignees:p.assignees,start:p.start,end:p.end,milestone:p.milestone,
      tags:p.tags,kind:"note",deps:[],custom:{}} satisfies Task;
  });
  return buildWorkPlan({tasks,settings,period:r.period,board:r.board,today,marks});
}
export const baselineCaption=(r:ActualReport)=>r.snapshot ? "תוכנית מיום "+r.snapshot.exported.slice(0,10) :
  "התכנון משוחזר מהלוח הנוכחי. ללא תמונת תוכנית אי אפשר למדוד החלקות ותוספות.";
export function reportTables(r:ActualReport){
  const keys: (keyof Summary)[]=["person","planned","onTime","late","carried","dropped",...(r.total.open?["open" as const]:[]),...(r.snapshot?["added" as const]:[]),"percent"];
  const labels:Record<keyof Summary,string>={person:"אחראי",planned:"תוכנן",...outcomes,percent:"אחוז בזמן"};
  const summary=[keys.map(k=>labels[k]),...[...r.summary,r.total].map(s=>keys.map(k=>k==="percent" ? s.percent===null?"—":s.percent+"%" : String(s[k])))];
  const exceptions=r.rows.filter(x=>x.outcome==="late"||x.outcome==="carried"||x.outcome==="dropped"||x.outcome==="added"||(x.outcome==="open" && !!x.slip));
  const who=(x:ActualRow)=>x.assignees.map(linkLabel).join(", ")||"ללא אחראי";
  exceptions.sort((a,b)=>who(a).localeCompare(who(b),"he") || (b.slip??0)-(a.slip??0) || a.name.localeCompare(b.name,"he"));
  const deviations=[["משימה","אחראי","יעד מתוכנן","סיום או יעד חדש","ימי חריגה","תוצאה","סיבה"],...exceptions.map(x=>[
    x.name,who(x),x.plannedEnd??"—",x.actualEnd??"—",x.slip===null?"—":String(x.slip),outcomes[x.outcome]+(x.flags.includes("no done date")?" (חסר תאריך סיום)":""),
    x.reason || "חסרה סיבה"])];
  return {summary,deviations};
}
export function factsNote(r:ActualReport):string {
  const {summary,deviations}=reportTables(r);
  const md=(rows:string[][])=>[rows[0],rows[0].map(()=>"---"),...rows.slice(1)].map(row=>"| "+row.map(s=>s.replace(/\|/g,"\\|").replace(/[\r\n]+/g," ")).join(" | ")+" |").join("\n");
  const lines=["---","kind: task-gantt/actual","period: "+JSON.stringify(r.period.label),"snapshot: "+JSON.stringify(r.snapshot ? r.snapshotPath ?? r.snapshot.deck.replace(/\.pptx$/i,".plan.json") : null),"---",
    "# ביצוע מול תכנון",r.period.start+" — "+r.period.end,baselineCaption(r),"","## סיכום",md(summary),"","## סטיות",md(deviations),"","## דגלים ומקורות"];
  for(const row of r.rows) lines.push("- "+row.path+" · "+outcomes[row.outcome]+(row.flags.length?" · חסר תאריך סיום":"")+(row.current && row.current.path!==row.path ? " · "+row.current.path : ""));
  lines.push("","## עבודה שנוספה",...r.rows.filter(x=>x.outcome==="added").map(x=>"- "+x.path));
  return lines.join("\n")+"\n";
}
