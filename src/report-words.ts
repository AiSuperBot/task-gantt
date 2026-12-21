// The words of the status report, in the language picked for each report (the interface itself stays English). English is the interface's
// own wording; Hebrew is written here, neutral in gender where Hebrew would otherwise need one. Passed to the report as a whole, so building a
// report in Hebrew never switches the interface's language, even when it fails half-way
import { t as tr, type ChangeWord } from "./i18n";
import type { Health } from "./report";

export type ReportLang = "en" | "he";

export interface ReportWords {
  lang: ReportLang;
  health: Record<Health, string>;
  was: (health: string) => string; // the health of the last report, when it differs
  asks: string; // what the leader needs from the manager (decisions, with by when)
  asksNone: string; // after the asks' title when there are none
  asked: (day: string) => string; // an ask still open from an earlier report: since when
  attention: string;
  task: string;
  people: string;
  unassigned: string;
  reason: string;
  doneSince: (day: string) => string;
  now: string;
  next: string;
  projects: string;
  project: string;
  progress: string;
  status: string;
  openCounts: (open: number, running: number, blocked: number, late: number, urgent: number) => string;
  sprint: (day: number, days: number, done: number, total: number) => string;
  steps: (done: number, total: number) => string;
  late: (workdays: number) => string;
  extended: (times: number) => string;
  planned: (day: string) => string;
  interrupts: (names: string) => string;
  isNew: string;
  urgent: string;
  overdue: string;
  blocked: string;
  overdueOn: (due: string) => string;
  blockedSince: (status: string, day: string, workdays: number) => string;
  stuck: (steps: string, n: number) => string;
  changeSince: (day: string) => string;
  changeTitle: (day: string, n: number) => string;
  changeNone: string;
  changeReopened: string;
  changeDueRemoved: (d: string) => string;
  changeDueSet: (d: string) => string;
  changeOwners: (people: string) => string;
  changeCount: (kind: ChangeWord, n: number) => string;
  changeGroup: (kind: Exclude<ChangeWord, "done">) => string;
  changeWas: (what: string) => string;
  changeUnblocked: string; // solved: blocked and overdue then, still overdue now
  changeDue: (from: string, to: string, shift: number) => string;
  changeCancelled: string;
  changeGone: string;
  vaultRoot: string;
}

const workdays = (n: number) => `${n} ${n === 1 ? "יום עבודה" : "ימי עבודה"}`;
// a count of tasks (משימה, feminine) with its word in the singular for one
const tasks = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const HE: ReportWords = {
  lang: "he",
  health: { onTrack: "כמתוכנן", atRisk: "בסיכון", offTrack: "בחריגה מהתכנון" },
  was: (h) => `קודם: ${h}`,
  asks: "מה נדרש ממך",
  asksNone: "אין בקשות השבוע",
  asked: (d) => `ממתינה למענה מאז ${d}`,
  attention: "לתשומת לב",
  task: "משימה",
  people: "אחראים",
  unassigned: "ללא אחראי",
  reason: "סיבה",
  doneSince: (d) => `הושלם מאז ${d}`,
  now: "עכשיו",
  next: "הבא",
  projects: "פרויקטים",
  project: "פרויקט",
  progress: "התקדמות",
  status: "מצב",
  openCounts: (o, r, b, l, u) => [tasks(o, "פתוחה", "פתוחות"), r ? `${r} בביצוע` : "", b ? tasks(b, "חסומה", "חסומות") : "", l ? `${l} באיחור` : "", u ? tasks(u, "דחופה", "דחופות") : ""].filter(Boolean).join(" · "),
  sprint: (d, n, done, total) => `יום ${d} מתוך ${n} · משימות שהושלמו: ${done} מתוך ${total}`,
  steps: (d, t) => `צעדים שהושלמו: ${d} מתוך ${t}`,
  late: (n) => `באיחור של ${workdays(n)}`,
  extended: (n) => (n === 1 ? "הוארך פעם אחת" : n === 2 ? "הוארך פעמיים" : `הוארך ${n} פעמים`),
  planned: (d) => `תוכנן ל־${d}`,
  interrupts: (names) => `קוטע את ${names}`,
  isNew: "חדש",
  urgent: "דחוף",
  overdue: "באיחור",
  blocked: "חסום",
  overdueOn: (d) => `באיחור: יעד ${d}`,
  blockedSince: (what, d, n) => `${what} מאז ${d}${n > 0 ? ` (${workdays(n)})` : ""}`,
  stuck: (steps, n) => `${n === 1 ? "צעד חסום" : `${n} צעדים חסומים`}${steps ? `: ${steps}` : ""}`,
  changeSince: (d) => `מאז ${d}:`,
  changeTitle: (d, n) => `מה השתנה מאז ${d} (${n})`,
  changeNone: "אין שינויים",
  changeReopened: "נפתחה מחדש",
  changeDueRemoved: (d) => `הוסר תאריך היעד ${d}`,
  changeDueSet: (d) => `נקבע יעד ל־${d}`,
  changeOwners: (people) => `אחריות קודמת · ${people}`,
  changeCount: (k, n) => {
    switch (k) {
      case "done": return tasks(n, "הושלמה", "הושלמו");
      case "problem": return n === 1 ? "בעיה חדשה אחת" : `${n} בעיות חדשות`;
      case "solved": return tasks(n, "נפתרה", "נפתרו");
      case "moved": return n === 1 ? "יעד אחד השתנה" : `${n} יעדים השתנו`;
      case "updated": return tasks(n, "עודכנה", "עודכנו");
      case "added": return tasks(n, "נוספה", "נוספו");
      case "dropped": return tasks(n, "ירדה", "ירדו");
    }
  },
  changeGroup: (k) => ({ problem: "בעיות חדשות", solved: "נפתרו", moved: "יעדים שהשתנו", updated: "פתיחה מחדש או שינוי אחריות", added: "נוספו", dropped: "ירדו" })[k],
  changeWas: (w) => `היה: ${w}`,
  changeUnblocked: "החסימה הוסרה · המשימה עדיין באיחור",
  // the arrow points from the first date to the second in a right-to-left line
  changeDue: (from, to, n) => `יעד ${from} ← ${to}${n ? ` (${n > 0 ? "+" : "−"}${workdays(Math.abs(n))})` : ""}`,
  changeCancelled: "בוטלה",
  changeGone: "כבר לא על הלוח",
  vaultRoot: "הכספת",
};

// the words for a report in `lang`: English from the interface's own strings, Hebrew from the table above
export function reportWords(lang: ReportLang): ReportWords {
  if (lang === "he") return HE;
  const s = tr();
  return {
    lang: "en",
    health: { onTrack: s.healthOnTrack, atRisk: s.healthAtRisk, offTrack: s.healthOffTrack },
    was: s.reportWas,
    asks: s.reportAsks,
    asksNone: s.reportAsksNone,
    asked: s.reportAsked,
    attention: s.reportAttention,
    task: s.colTask,
    people: s.fieldAssignee,
    unassigned: s.presetUnassigned,
    reason: s.fieldAttention,
    doneSince: s.doneSince,
    now: s.teamNow,
    next: s.teamNext,
    projects: s.reportProjects,
    project: s.reportProject,
    progress: s.fieldProgress,
    status: s.fieldStatus,
    openCounts: s.headingCount,
    sprint: s.sprintLine,
    steps: s.cardsChecked,
    late: s.workdaysLate,
    extended: s.extendedTimes,
    planned: s.plannedOn,
    interrupts: s.interruptsWhat,
    isNew: s.reportNew,
    urgent: s.excUrgent,
    overdue: s.excOverdue,
    blocked: s.attBlocked,
    overdueOn: s.attOverdue,
    blockedSince: s.attSince,
    stuck: s.attStuck,
    changeSince: s.changeSince,
    changeTitle: s.changeTitle,
    changeNone: s.changeNone,
    changeReopened: s.changeReopened,
    changeDueRemoved: s.changeDueRemoved,
    changeDueSet: s.changeDueSet,
    changeOwners: s.changeOwners,
    changeCount: s.changeCount,
    changeGroup: s.changeGroup,
    changeWas: s.changeWas,
    changeUnblocked: s.changeUnblocked,
    changeDue: s.changeDue,
    changeCancelled: s.changeCancelled,
    changeGone: s.changeGone,
    vaultRoot: s.vaultRoot,
  };
}
