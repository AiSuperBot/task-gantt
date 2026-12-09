// Tests for the status report: what changed since the last one, and its Markdown and Confluence forms
import { readShots, lastShot, keepShots, diffShots, reportMarkdown, reportWiki, wikiText, validMacro } from "./report.mjs";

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

const FSI = String.fromCharCode(0x2068);
const PDI = String.fromCharCode(0x2069);
const cal = { off: [5, 6] }; // Friday and Saturday off: a Sunday-to-Thursday week
const t = (name, o = {}) => ({ path: `Team/${o.project ?? "Ops"}/${name}.md`, name, project: "Ops", people: ["Dana"], group: "active", problems: [], ...o });

// ── what is kept, and what a report compares with ──
const shots = readShots([
  { day: "2026-11-26", health: "onTrack", tasks: [t("A"), { path: 3 }, t("B", { group: "nope" }), t("C", { end: "26.11" })] },
  { day: "bad", tasks: [] },
  { day: "2026-12-03", health: "sideways", tasks: [] },
  null,
]);
check("readShots keeps well-formed reports only", shots.length === 2);
check("readShots drops malformed tasks", shots[0].tasks.length === 1 && shots[0].tasks[0].name === "A");
check("readShots drops an unknown health", shots[1].health === undefined && shots[0].health === "onTrack");
check("readShots: not a list → nothing", readShots({ day: "2026-12-03" }).length === 0 && readShots(null).length === 0);
check("lastShot: the newest before today, never today's own", lastShot(shots, "2026-12-03").day === "2026-11-26");
check("lastShot: nothing earlier → none", lastShot(shots, "2026-11-26") === undefined);
const kept = keepShots(shots, { day: "2026-12-03", tasks: [] });
check("keepShots: the one compared with, then the new one", kept.map((s) => s.day).join() === "2026-11-26,2026-12-03");
const again = keepShots(kept, { day: "2026-12-03", health: "atRisk", tasks: [] });
check("keepShots: a second send the same day replaces it and keeps the anchor", again.length === 2 && again[0].day === "2026-11-26" && again[1].health === "atRisk");
check("keepShots: the first report keeps itself only", keepShots([], { day: "2026-12-03", tasks: [] }).length === 1);

// ── what changed ──
const before = {
  day: "2026-11-26",
  health: "onTrack",
  tasks: [
    t("Payroll fix"),
    t("Login API"),
    t("DB adapter", { group: "deferred", problems: ["blocked"] }),
    t("Report export", { end: "2026-11-30", people: ["Lior"] }),
    t("Old export"),
    t("Gone task"),
    t("Moved folder", { end: "2026-12-10" }),
    t("Hotfix login", { problems: ["urgent"] }),
    t("Finished long ago", { group: "completed" }),
    t("Late and moved", { end: "2026-11-25" }),
  ],
};
const now = {
  day: "2026-12-03",
  health: "atRisk",
  tasks: [
    t("Payroll fix", { group: "completed" }),
    t("Login API", { group: "deferred", problems: ["blocked"] }),
    t("DB adapter"),
    t("Report export", { end: "2026-12-07", people: ["Lior"] }),
    t("Old export", { group: "cancelled" }),
    { ...t("Moved folder", { end: "2026-12-10" }), path: "Team/Infra/Moved folder.md", project: "Infra" },
    t("Hotfix login", { problems: ["urgent"] }),
    t("Finished long ago", { group: "completed" }),
    t("Audit checklist", { people: ["Noa"] }),
    t("Quick win", { group: "completed" }),
    t("Fire", { problems: ["urgent"] }),
    t("Late and moved", { end: "2026-12-01", problems: ["overdue"] }),
  ],
};
const ch = diffShots(before, now, cal);
const kinds = Object.fromEntries(ch.list.map((c) => [c.path.split("/").pop().replace(".md", ""), c]));
check("since: the earlier report's day", ch.since === "2026-11-26");
check("health: the earlier one, when it changed", ch.health === "onTrack");
check("health: unchanged → none", diffShots(before, { ...now, health: "onTrack" }, cal).health === undefined);
check("done: open then, finished now (and new work already finished)", ch.done.map((p) => p.split("/").pop()).sort().join() === "Payroll fix.md,Quick win.md");
check("done: finished both times isn't news", !ch.done.some((p) => p.includes("Finished long ago")));
const moved = diffShots(before, { ...now, tasks: [...now.tasks, t("Old work", { group: "completed", done: "2026-10-20" }), t("New and done", { group: "completed", done: "2026-11-30" })] }, cal);
check("done: new on the board but finished before that report isn't news; finished after it is", !moved.done.some((p) => p.includes("Old work")) && moved.done.some((p) => p.includes("New and done")));
check("readShots: a malformed finish day drops the task", readShots([{ day: "2026-11-26", tasks: [t("A", { done: "20.10" })] }])[0].tasks.length === 0);
check("a new problem", kinds["Login API"]?.kind === "problem");
check("new work with a problem is a problem, not merely added", kinds["Fire"]?.kind === "problem");
check("solved, with what it needed then", kinds["DB adapter"]?.kind === "solved" && kinds["DB adapter"].was.join() === "blocked");
check("moved: from, to and the shift in workdays (Mon → next Mon is +5 in a Sun–Thu week)", kinds["Report export"]?.kind === "moved" && kinds["Report export"].from === "2026-11-30" && kinds["Report export"].to === "2026-12-07" && kinds["Report export"].shift === 5);
check("a problem that also moved says so (Wed → Tue over a weekend is +4)", kinds["Late and moved"]?.kind === "problem" && kinds["Late and moved"].shift === 4);
check("a problem still there isn't new", !kinds["Hotfix login"]);
check("added", kinds["Audit checklist"]?.kind === "added");
check("a task moved to another folder is the same task", !kinds["Moved folder"] && !ch.dropped.some((d) => d.name === "Moved folder"));
check("dropped: cancelled, and gone from the board", ch.dropped.map((d) => `${d.name}:${d.cancelled}`).sort().join() === "Gone task:false,Old export:true");
check("order: problems, solved, moved, added", ch.list.map((c) => c.kind).join() === "problem,problem,problem,solved,moved,added");
check("an earlier date is a negative shift", diffShots({ day: "2026-11-26", tasks: [t("X", { end: "2026-12-07" })] }, { day: "2026-12-03", tasks: [t("X", { end: "2026-11-30" })] }, cal).list[0].shift === -5);

// ── Markdown ──
const doc = {
  title: "Team · Thu 3 Dec",
  health: { kind: "atRisk", label: "At risk · was On track" },
  headline: ["Vendor slip moves Data migration a week."],
  asks: { title: "What I need from you", lines: [{ text: "Approve 2 overtime days for Ben" }] },
  changes: { since: "Since Thu 26 Nov:", counts: "2 done · 1 new problem", title: "What changed since Thu 26 Nov (2)", groups: [
    { title: "New problems", lines: [{ text: "Login API — Dana · Blocked: security approval" }] },
    { title: "Dates moved", lines: [{ text: "Report export — Lior · due Mon 30 Nov → Mon 7 Dec (+5 workdays)" }] },
  ] },
  sprint: { name: "Sprint 12 — adapter live", line: "▰▰▰▱▱▱▱▱▱▱ day 8 of 10 · 3 of 13 done" },
  sections: [
    { title: "Needs attention", head: ["Task", "Assignee", "Attention"], rows: [{ cells: ["Login API", "Dana", "Blocked: a|b"], mark: "new" }, { cells: ["Hotfix", "Ben", "Urgent"] }] },
    { title: "Now", lines: [{ text: "DB adapter — Ben · 4/7 steps" }] },
    { title: "Empty", lines: [] },
  ],
};
const md = reportMarkdown(doc);
check("md: the title, then the health as a coloured callout with the headline in it", md.startsWith("## Team · Thu 3 Dec\n\n> [!warning] At risk · was On track\n> Vendor slip"));
check("md: what I need right after the health", md.indexOf("### What I need from you (1)") > md.indexOf("[!warning]") && md.indexOf("### What I need from you") < md.indexOf("Since Thu 26 Nov"));
check("md: one line of counts, then the list folded", md.includes("**Since Thu 26 Nov:** 2 done · 1 new problem\n\n> [!abstract]- What changed since Thu 26 Nov (2)\n> **New problems**\n> - Login API"));
check("md: groups apart inside the callout", md.includes("security approval\n>\n> **Dates moved**"));
check("md: a new row is marked in place, highlighted", md.includes("| Login API ==new== | Dana | Blocked: a\\|b |"));
check("md: a section heading counts its lines; an empty section is left out", md.includes("### Now (1)") && !md.includes("Empty"));
check("md: no changes, no title → only the counts line", reportMarkdown({ ...doc, changes: { since: "Since Thu 26 Nov:", counts: "no changes", groups: [] } }).includes("**Since Thu 26 Nov:** no changes\n") && !reportMarkdown({ ...doc, changes: { since: "S", counts: "c", groups: [] } }).includes("[!abstract]"));
check("md: a headline without a health is plain", reportMarkdown({ title: "T", headline: ["a", "b"], sections: [] }) === "## T\n\na\nb\n");
const none = { title: "What I need from you:", text: "nothing this time." };
check("md: nothing asked is said in a line; asks, when there are any, take its place", reportMarkdown({ title: "T", headline: [], asksNone: none, sections: [] }) === "## T\n\n**What I need from you:** nothing this time.\n" && !reportMarkdown({ ...doc, asksNone: none }).includes("nothing this time"));
check("wiki: nothing asked is said in a line", reportWiki({ title: "T", headline: [], asksNone: none, sections: [] }).includes(`\n*${FSI}What I need from you:${PDI}* ${FSI}nothing this time.${PDI}\n`));

// ── Confluence wiki markup ──
const w = reportWiki(doc);
check("wiki: the title as h2", w.startsWith(`h2. ${FSI}Team · Thu 3 Dec${PDI}\n`));
check("wiki: the health as a panel of its colour, the headline inside", w.includes(`{note:title=At risk · was On track}\n${FSI}Vendor slip moves Data migration a week.${PDI}\n{note}`));
check("wiki: what changed in an Expand macro under the counts", w.includes(`*${FSI}Since Thu 26 Nov:${PDI}* ${FSI}2 done · 1 new problem${PDI}\n{expand:title=What changed since Thu 26 Nov (2)}\n*${FSI}New problems${PDI}*\n* ${FSI}Login API`) && w.includes("\n{expand}\n"));
check("wiki: a table with a header row, and a status lozenge for new", w.includes(`||${FSI}Task${PDI}||${FSI}Assignee${PDI}||${FSI}Attention${PDI}||`) && w.includes(`|${FSI}Login API${PDI} {status:title=new}|${FSI}Dana${PDI}|${FSI}Blocked: a\\|b${PDI}|`));
check("wiki: lists as * items", w.includes(`* ${FSI}DB adapter — Ben · 4/7 steps${PDI}`));
check("wiki: wrapped in a macro when one is named", reportWiki(doc, "rtl").startsWith("{rtl}\nh2.") && reportWiki(doc, "rtl").endsWith("{rtl}\n"));
check("wiki: a bad macro name wraps nothing", reportWiki(doc, "rtl}{x").startsWith("h2.") && !validMacro("") && validMacro("hebrew-text"));
check("wikiText escapes markup characters", wikiText("{x} [y] *b* _i_ +u+ ^s^ ~t~ !img!") === `${FSI}\\{x\\} \\[y\\] \\*b\\* \\_i\\_ \\+u\\+ \\^s\\^ \\~t\\~ \\!img\\!${PDI}`);
check("wikiText: a hyphen inside a word stays, one at a word's edge is escaped", wikiText("re-run 2026-12-03 -x- a - b") === `${FSI}re-run 2026-12-03 \\-x\\- a - b${PDI}`);
check("wikiText: a backslash can't become a line break; lines join", !wikiText("a\\\\b").includes("\\\\") && wikiText("a\nb") === `${FSI}a b${PDI}`);
check("wiki: a macro parameter keeps no separators", reportWiki({ ...doc, health: { kind: "onTrack", label: "a|b}c=d" } }).includes("{tip:title=a b c d}"));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
