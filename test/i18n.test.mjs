// Tests for the report's words: Hebrew says everything English says, and writing a report in Hebrew leaves the interface English
import { reportWords } from "./report-words.mjs";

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

const en = reportWords("en");
const he = reportWords("he");
const keys = Object.keys(en);
check("Hebrew has every word English has, of the same kind (a word or a phrase built from values)", keys.every((k) => k in he && typeof he[k] === typeof en[k]) && Object.keys(he).length === keys.length);
check("the health words in both", ["onTrack", "atRisk", "offTrack"].every((k) => en.health[k] && he.health[k]));

// every Hebrew word or phrase reads in Hebrew (a value it is given stays as given)
const sample = (f) => f.length === 0 ? f() : f.length === 1 ? f("X") : f.length === 2 ? f("X", 2) : f.length === 3 ? f("X", "Y", 3) : f(5, 2, 1, 1, 1);
const hebrew = (s) => /[֐-׿]/.test(s);
const values = keys.filter((k) => !["lang", "health", "changeCount", "changeGroup"].includes(k)).map((k) => [k, typeof he[k] === "function" ? sample(he[k]) : he[k]]);
const english = values.filter(([, v]) => !hebrew(String(v))).map(([k]) => k);
check(`every Hebrew phrase is in Hebrew${english.length ? ` (not: ${english.join(", ")})` : ""}`, english.length === 0);
check("the change words cover every kind in Hebrew", ["done", "problem", "solved", "moved", "added", "dropped"].every((k) => hebrew(he.changeCount(k, 2))) && ["problem", "solved", "moved", "added", "dropped"].every((k) => hebrew(he.changeGroup(k))));
check("a count of one takes the singular (1 פתוחה, 1 הושלמה), more the plural", he.openCounts(1, 0, 1, 0, 1) === "1 פתוחה · 1 חסומה · 1 דחופה" && he.openCounts(3, 1, 2, 1, 2) === "3 פתוחות · 1 בביצוע · 2 חסומות · 1 באיחור · 2 דחופות" && he.changeCount("done", 1) === "1 הושלמה" && he.changeCount("done", 2) === "2 הושלמו");
check("the health in plain Hebrew", he.health.onTrack === "כמתוכנן" && he.health.atRisk === "בסיכון" && he.health.offTrack === "בחריגה מהתכנון");
check("the requests: heading, none this week, and one still waiting since its first day", he.asks === "מה נדרש ממך" && he.asksNone === "אין בקשות השבוע" && he.asked("יום ה׳, 3 בדצמ׳") === "ממתינה למענה מאז יום ה׳, 3 בדצמ׳");
check("exceptions are for attention, counts name what they count first", he.attention === "לתשומת לב" && he.steps(1, 1) === "צעדים שהושלמו: 1 מתוך 1" && he.sprint(8, 10, 3, 13) === "יום 8 מתוך 10 · משימות שהושלמו: 3 מתוך 13");
check("a blocker cleared while the work stays overdue", he.changeUnblocked === "החסימה הוסרה · המשימה עדיין באיחור" && en.changeUnblocked === "blocker cleared · still overdue");
check("a due date moved reads from the first date to the second in a right-to-left line", he.changeDue("A", "B", 2).indexOf("A") < he.changeDue("A", "B", 2).indexOf("←") && he.changeDue("A", "B", 2).indexOf("←") < he.changeDue("A", "B", 2).indexOf("B"));

// the interface stays English: Hebrew words are handed to the report, the interface's own strings never change
const before = JSON.stringify(Object.keys(en).map((k) => (typeof en[k] === "function" ? sample(en[k]) : JSON.stringify(en[k]))));
reportWords("he");
const after = JSON.stringify(Object.keys(reportWords("en")).map((k) => (typeof en[k] === "function" ? sample(reportWords("en")[k]) : JSON.stringify(reportWords("en")[k]))));
check("writing a report in Hebrew leaves the interface's words English", before === after && en.asks === "What I need from you");

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
