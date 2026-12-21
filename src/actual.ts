import type { Task, StatusDef, StatusGroup } from "./types";
import { anchorStart, dueOf, sprintTag, statusGroupOf } from "./model";
import { isSprint } from "./lanes";
import { dayIndex, dayToStr } from "./timeline";
import { buildWorkPlan, type PlanPeriod } from "./workplan";
import type { GanttSettings } from "./settings";
import { workdaysBetween } from "./schedule";
import { linkLabel } from "./links";

export interface PlanTask {
  path: string; name: string; project: string; assignees: string[];
  status: string; statusGroup: StatusGroup; start?: string; end?: string; milestone: boolean; tags: string[];
  sprint?: boolean; // a sprint note, as the board read it (older saved plans: from the tags)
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
    start: anchorStart(task), end: dueOf(task), milestone: !!task.milestone, tags: [...task.tags], sprint: isSprint(task), // kept as read: false too, or the tags would decide again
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

// pair earlier tasks with today's by the strongest evidence first: the same path, then the same name in the same project, then a name found
// once on each side. Each round pairs only what is still unpaired and unique on both sides, so an ambiguous name pairs nothing
export function pairUp<A extends { path: string; project: string; name: string }, B extends { path: string; project: string; name: string }>(left: A[], right: B[]): Map<A, B> {
  const pairs = new Map<A, B>(), used = new Set<B>();
  for (const key of [(t: A | B) => t.path, (t: A | B) => JSON.stringify([t.project, t.name]), (t: A | B) => t.name]) {
    const l = new Map<string, A[]>(), r = new Map<string, B[]>();
    for (const a of left) if (!pairs.has(a)) l.set(key(a), [...(l.get(key(a)) ?? []), a]);
    for (const b of right) if (!used.has(b)) r.set(key(b), [...(r.get(key(b)) ?? []), b]);
    for (const [k, as] of l) {
      const bs = r.get(k);
      if (as.length === 1 && bs?.length === 1) pairs.set(as[0], bs[0]), used.add(bs[0]);
    }
  }
  return pairs;
}

// added: work in the period that wasn't planned and wasn't finished in it; extra: work finished in the period (a recorded done date in it)
// that wasn't planned, whatever its dates
export type Outcome = "onTime" | "late" | "carried" | "dropped" | "open" | "added" | "extra";
export const outcomes: Record<Outcome,string> = {onTime:"בזמן",late:"באיחור",carried:"הועבר",dropped:"ירד מהתוכנית",open:"פתוח",added:"נוסף",extra:"בוצע ולא תוכנן"};
export const symbols: Record<Outcome,string> = {onTime:"✓",late:"✓",carried:"←",dropped:"✗",open:"○",added:"+",extra:"+✓"};
interface Settings extends Pick<GanttSettings,"statuses"|"tagColors"|"folderColors"|"nonWorkingDays"> {}
interface ActualRow {
  path:string; name:string; project:string; assignees:string[]; planned?:PlanTask; current?:Task;
  plannedEnd?:string; actualEnd?:string; outcome:Outcome; slip:number|null; reason?:string; flags:string[];
  extensions?:number; // how many times its due date was pushed out once under way
  match?:"path"|"renamed"|"name"; // how a planned task was found on the board: by its path, by a rename seen since the plan, or by its name only (a guess)
  done?:boolean; // finished on the board now (actualEnd is then its done date, else its due date)
}
// a rename this computer saw (a teammate's arrives as a rename too), so a plan saved before it still finds the task
export interface Rename { from:string; to:string; at:string } // at: ISO time
export function readRenames(v:unknown):Rename[] {
  return Array.isArray(v) ? v.filter((r):r is Rename=>!!r && typeof r.from==="string" && typeof r.to==="string" && typeof r.at==="string") : [];
}
// where a path went after `since` (ISO time), the renames oldest first; a folder's rename moves everything under it
export function followRenames(path:string, renames:readonly Rename[], since:string):string {
  for(const r of renames) if(r.at>since && (path===r.from || path.startsWith(r.from+"/"))) path=r.to+path.slice(r.from.length);
  return path;
}
// the renames kept once another is seen (the latest 2000). Obsidian reports a folder's rename, then one for each folder and note under it:
// those the folder's already covers (moments ago) aren't kept again
export function addRename(renames:readonly Rename[], from:string, to:string, at:string):readonly Rename[] {
  const last=renames[renames.length-1];
  if(last && Date.parse(at)-Date.parse(last.at)<10_000 && followRenames(from,[last],"")===to) return renames;
  return [...renames,{from,to,at}].slice(-2000);
}
interface Summary extends Record<Outcome,number> { person:string; planned:number; pastDue:number; percent:number|null }
export interface ActualReport {
  rows:ActualRow[]; summary:Summary[]; total:Summary; snapshot:Snapshot|null; snapshotPath?:string; period:PlanPeriod; board:string; flags:string[];
}
// routine and unavailable work isn't planned work, nor is a sprint note (by what the board read: a step tagged #sprint/12 leaves a Kanban task a task)
const ignored = (tags:string[]) => tags.some(t => /^(?:routine|שוטף|unavailable|אי-זמינות)(?:\/|$)/iu.test(t));
const inPeriod = (task:PlanTask, p:PlanPeriod) => !!(task.start || task.end) && (task.start ?? task.end!) <= p.end && (task.end ?? task.start!) >= p.start;

export function compare(snapshot: Snapshot|null, tasks: Task[], opts:{period:PlanPeriod;today:number;settings:Settings;board?:string;snapshotPath?:string;renames?:readonly Rename[]}): ActualReport {
  const period=snapshot?.period ?? opts.period, cal={off:opts.settings.nonWorkingDays};
  const current=tasks.filter(t => !ignored(t.tags) && !isSprint(t));
  // a saved plan's sprint note: as the plan says, else (a plan saved before it said) as the board reads the same task now, else by its tags
  const live=new Map(tasks.map(t=>[t.path,t] as const));
  const sprintPlan=(t:PlanTask)=>(t.sprint ?? (live.has(t.path) ? isSprint(live.get(t.path)!) : t.tags.some(sprintTag)))===true;
  const mapped=new Map(current.map(t => [t,planTask(t,opts.settings.statuses)]));
  const visible=new Set(current.filter(t=> inPeriod(mapped.get(t)!,period) && mapped.get(t)!.statusGroup!=="cancelled"));
  const plans=snapshot ? snapshot.tasks.filter(t=>!ignored(t.tags) && !sprintPlan(t)) : [...visible].map(t=>mapped.get(t)!);
  // a planned task is looked for where the renames seen since the plan took it, then by its name. A path another planned task was renamed
  // into had been left by its own task first (a rename can't overwrite a note), so that one is looked for by its name only
  const to=new Map(plans.map(p=>[p,snapshot ? followRenames(p.path,opts.renames ?? [],snapshot.exported) : p.path] as const));
  const arrived=new Set(plans.filter(p=>to.get(p)!==p.path).map(p=>to.get(p)!));
  const moved=new Map(plans.map(p=>[{...p,path:to.get(p)===p.path && arrived.has(p.path) ? "\0"+p.path : to.get(p)!},p] as const));
  const where=new Map<string,number>(); for(const m of moved.keys()) where.set(m.path,(where.get(m.path) ?? 0)+1);
  const back=new Map(current.map(t=>[mapped.get(t)!,t] as const));
  // found where it was (or was renamed to), which only one planned task leads to; else by its name, a guess the facts note flags
  const matches=new Map([...pairUp([...moved.keys()],[...back.keys()])].map(([m,q])=>{
    const t=back.get(q)!, p=moved.get(m)!;
    return [p,{task:t,match:(t.path!==m.path || where.get(m.path)!==1 ? "name" : t.path===p.path ? "path" : "renamed") as ActualRow["match"]}] as const;
  }));
  const used=new Set([...matches.values()].map(m=>m.task));
  const rows:ActualRow[]=plans.map(p=>{
    const m=matches.get(p), t=m?.task, group=t && mapped.get(t)!.statusGroup;
    // without a saved plan each task is measured against its own: the due date before its first extension, else its due date
    const plannedEnd=(!snapshot && t?.planned) || p.end; // a task with only a start date has no due date, so it is never late
    const due=t && dueOf(t), actualEnd=group==="completed" ? t!.completed ?? due : due;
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
      outcome,slip:outcome!=="dropped" ? businessSlip : null,reason:t?.deviation,flags,extensions:t?.extensions,done:group==="completed",
      match:m?.match};
  });
  // work the plan didn't have: finished in the period by its recorded done date (whatever its dates), else added while its dates are in the period.
  // Without a saved plan nothing can be told apart, so there is none
  if(snapshot) for(const t of [...current].sort((a,b)=>a.path<b.path ? -1 : a.path>b.path ? 1 : 0)) if(!used.has(t)){ // by path: the same note on every export
    const p=mapped.get(t)!, done=p.statusGroup==="completed";
    const extra=done && !!t.completed && t.completed>=period.start && t.completed<=period.end;
    if(!extra && (!visible.has(t) || (done && !!t.completed && t.completed<period.start))) continue; // (finished before the period began)
    rows.push({path:t.path,name:p.name,project:p.project,assignees:p.assignees,current:t,actualEnd:t.completed ?? p.end,
      outcome:extra ? "extra" : "added",slip:null,reason:t.deviation,flags:done && !t.completed ? ["no done date"] : [],extensions:t.extensions,done});
  }
  const empty=(person:string):Summary=>({person,planned:0,onTime:0,late:0,carried:0,dropped:0,open:0,added:0,extra:0,pastDue:0,percent:null});
  const persons=new Map<string,Summary>(),total=empty("סה״כ");
  // open work past its date (the planned one, or the current) is due and not done by it, as Insights counts it, so both say the same %
  const today=dayToStr(opts.today);
  function count(s:Summary,r:ActualRow){s[r.outcome]++;if(r.planned)s.planned++;if(r.outcome==="open" && [r.plannedEnd,r.actualEnd].some(d=>!!d && d<today))s.pastDue++;}
  for(const r of rows){
    count(total,r);
    for(const person of new Set(r.assignees.length?r.assignees.map(linkLabel):["ללא אחראי"])){
      const s=persons.get(person) ?? empty(person);count(s,r);persons.set(person,s);
    }
  }
  const summary=[...persons.values()].sort((a,b)=>a.person.localeCompare(b.person,"he"));
  for(const s of [...summary,total]){const d=s.onTime+s.late+s.carried+s.pastDue;s.percent=d ? Math.round(100*s.onTime/d) : null;}
  return {period,board:opts.board??snapshot?.board??"",snapshot,snapshotPath:opts.snapshotPath,rows,summary,total,flags:snapshot?[]:["no snapshot"]};
}
export function buildActualPlan(r:ActualReport,settings:Settings,today:number) {
  const marks=new Map<string,Outcome>();
  const tasks=r.rows.map((row,i)=>{
    const p=row.planned ?? planTask(row.current!,settings.statuses);
    // each row its own mark: a task renamed since the plan and a new one at its old path are two boxes
    const key=marks.has(row.current?.path ?? p.path) ? `${row.current?.path ?? p.path}#${i}` : row.current?.path ?? p.path;
    marks.set(key,row.outcome);
    // finished outside the plan with no dates in the period: drawn on the day it was finished
    const [start,end]=row.outcome==="extra" && !inPeriod(p,r.period) ? [row.actualEnd,row.actualEnd] : [p.start,p.end];
    return {path:key,name:p.name,groups:[p.project],assignees:p.assignees,start,end,milestone:p.milestone,
      tags:p.tags,sprint:false,kind:"note",deps:[],custom:{}} satisfies Task; // (its rows never hold a sprint note)
  });
  return buildWorkPlan({tasks,settings,period:r.period,board:r.board,today,marks});
}
export const baselineCaption=(r:ActualReport)=>r.snapshot ? "תוכנית מיום "+r.snapshot.exported.slice(0,10) :
  "התוכנית המקורית אינה זמינה (לא נשמרה בתחילת התקופה), ולכן אי אפשר לזהות בוודאות עבודה שלא תוכננה. כל משימה נמדדת מול היעד שלה לפני ההארכה הראשונה.";
// the summary slide's line: the period and what it is measured against
export const summaryCaption=(r:ActualReport)=>r.period.label+" · "+baselineCaption(r);
// how many times a task's due date was pushed out, as the deck says it
const extendedHe=(n?:number)=>!n ? "" : n===1 ? "הוארך פעם אחת" : n===2 ? "הוארך פעמיים" : `הוארך ${n} פעמים`;
const who=(x:ActualRow)=>x.assignees.map(linkLabel).join(", ")||"ללא אחראי";
export function reportTables(r:ActualReport){
  // open work past its date has its column, so the % can be read off the table. Without a saved plan nothing is known to be dropped from it
  // or added to it, so those columns aren't shown
  const keys: (keyof Summary)[]=["person","planned","onTime","late","carried",...(r.snapshot?["dropped" as const]:[]),...(r.total.open?["open" as const]:[]),...(r.total.pastDue?["pastDue" as const]:[]),...(r.snapshot?["added" as const,"extra" as const]:[]),"percent"];
  const labels:Record<keyof Summary,string>={person:"אחראי",planned:"תוכנן",...outcomes,pastDue:"עבר מועדו",percent:"אחוז בזמן"};
  const summary=[keys.map(k=>labels[k]),...[...r.summary,r.total].map(s=>keys.map(k=>k==="percent" ? s.percent===null?"—":s.percent+"%" : String(s[k])))];
  // work finished outside the plan has a table of its own, and added work no slip to explain
  const exceptions=r.rows.filter(x=>x.outcome==="late"||x.outcome==="carried"||x.outcome==="dropped"||x.outcome==="added"||(x.outcome==="open" && !!x.slip));
  exceptions.sort((a,b)=>who(a).localeCompare(who(b),"he") || (b.slip??0)-(a.slip??0) || a.name.localeCompare(b.name,"he"));
  const deviations=[["משימה","אחראי","יעד מתוכנן","סיום או יעד חדש","ימי חריגה","תוצאה","סיבה"],...exceptions.map(x=>[
    x.name,who(x),x.plannedEnd??"—",x.actualEnd??"—",x.slip===null?"—":String(x.slip),outcomes[x.outcome]+(x.flags.includes("no done date")?" (חסר תאריך סיום)":"")+(x.extensions?" · "+extendedHe(x.extensions):""),
    x.reason || (x.outcome==="added" ? "—" : "חסרה סיבה")])];
  const extras=r.rows.filter(x=>x.outcome==="extra").sort((a,b)=>who(a).localeCompare(who(b),"he") || a.actualEnd!.localeCompare(b.actualEnd!) || a.name.localeCompare(b.name,"he"));
  const extra=[["משימה","אחראי","תאריך סיום"],...extras.map(x=>[x.name,who(x),x.actualEnd!])]; // a shared task once, with all its people
  return {summary,deviations,extra};
}
export function factsNote(r:ActualReport):string {
  const {summary,deviations,extra}=reportTables(r);
  const md=(rows:string[][])=>[rows[0],rows[0].map(()=>"---"),...rows.slice(1)].map(row=>"| "+row.map(s=>s.replace(/\|/g,"\\|").replace(/[\r\n]+/g," ")).join(" | ")+" |").join("\n");
  const lines=["---","kind: task-gantt/actual","board: "+JSON.stringify(r.board),"period: "+JSON.stringify(r.period.label),"period_start: "+r.period.start,"period_end: "+r.period.end,
    "snapshot: "+JSON.stringify(r.snapshot ? r.snapshotPath ?? r.snapshot.deck.replace(/\.pptx$/i,".plan.json") : null),"plan_date: "+(r.snapshot ? r.snapshot.exported.slice(0,10) : "null"),"---",
    "# ביצוע מול תכנון · "+r.period.label+(r.board ? " · "+r.board : ""),r.period.start+" — "+r.period.end,baselineCaption(r),"","## סיכום",md(summary),"","## סטיות",md(deviations),""];
  if(extra.length>1) lines.push("## בוצע ולא תוכנן",md(extra),"");
  // a planned task found only by its name may be another task with the same name: the lead checks it
  const guesses=r.rows.filter(x=>x.match==="name");
  if(guesses.length) lines.push("## התאמות לא ודאיות",...guesses.map(x=>"- "+x.path+" → "+x.current!.path+": לפי השם בלבד. לבדוק שזו אותה משימה."),"");
  // every task once: where it was planned, how it went, its people, the day it was done or is due, then where it is now when it moved
  lines.push("## דגלים ומקורות");
  for(const row of r.rows) lines.push("- "+row.path+" · "+outcomes[row.outcome]+" · "+who(row)+(row.actualEnd ? (row.done && !row.flags.includes("no done date") ? " · הושלם " : " · יעד ")+row.actualEnd : "")+(row.flags.length?" · חסר תאריך סיום":"")+(row.current && row.current.path!==row.path ? " · "+row.current.path : ""));
  return lines.join("\n")+"\n";
}
