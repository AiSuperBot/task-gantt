// the UI strings, in English (functions where parameterized)

import type { StatusGroup } from "./types";

// the kinds of change a status report counts since the last one
export type ChangeWord = "done" | "problem" | "solved" | "moved" | "updated" | "added" | "dropped";

const STRINGS = {
  // column headers
  colTask: "Task",
  colStart: "Start",
  colDue: "Due",
  colDuration: "Duration",
  editDuration: "Double-click to edit the duration (workdays)",
  durationDays: (n: number) => `${n}d`, // duration shown in workdays
  // toolbar
  undoAria: "Undo (Ctrl+Z)",
  undoShort: "Undo", // the Undo button in a notice
  undoAnyway: "Undo anyway", // undo even though a note changed since
  redoAnyway: "Redo anyway",
  changedSince: (label: string) => `Left “${label}” as it is: a note has changed since, and going back would overwrite it.`, // not undone: a note changed since
  renameBlocked: (label: string) => `“${label}” can't be put back: a note it renames is gone, or another note has its name now. It leaves the history, with the steps on those notes.`, // a note it renames is gone, or its old name is taken
  readOnlyStep: (label: string) => `You can only read this room now, so “${label}” can't be put back. It leaves the history.`, // a step in a room that became read-only
  writeFailed: "Some changes couldn't be saved. Undo puts back the ones that were.", // some writes failed
  depLoop: "Dependencies can't form a loop: these tasks would end up waiting on each other.", // dependencies would form a loop
  depRemoved: (type: string) => `Dependency removed (${type})`, // the notice after removing a dependency
  bodyChangedElsewhere: "This note changed elsewhere while you were editing it. Your text replaced it; Undo brings that version back.", // the body changed elsewhere while it was being edited
  vaultRoot: "Vault root", // the board name for the vault root
  reloadAria: "Reload",
  newTaskAria: "New task", // the button's visible words, so a spoken "New task" finds it
  today: "Today",
  // view options
  optGroupLabel: "Group by",
  optGroupFolder: "Folder",
  optColorLabel: "Color by",
  optShowEmpty: "Show empty folders",
  optColumns: "Columns",
  optFlat: "Flat",
  optRollup: "Roll up",
  optProgressLine: "Progress line",
  noneLabel: "(none)",
  // date filter (start/due); the field names reuse fieldStart/fieldDue, and today reuses today
  dfLabel: "Filters", // filter-row label
  dfAdd: "Add filter", // add a filter
  dfRemove: "Remove filter", // remove a filter
  dfOpIs: "is",
  dfOpBefore: "is before",
  dfOpAfter: "is after",
  dfOpOnOrBefore: "is on or before",
  dfOpOnOrAfter: "is on or after",
  dfOpEmpty: "is empty",
  dfOpNotEmpty: "is not empty",
  dfYesterday: "yesterday",
  dfTomorrow: "tomorrow",
  dfKindSpecific: "specific date", // specific date
  dfKindRelative: "relative date", // relative date
  dfKindRange: "date range", // date range
  dfDay: "day",
  dfWeek: "week",
  dfMonth: "month",
  dfAgo: "ago",
  dfFromNow: "from now",
  dfRangeTo: "to", // range separator
  dfOpIsNot: "is not", // category "is not"
  dfMatchLabel: "Show items matching", // "show items matching"
  dfMatchAll: "Match all", // match all
  dfMatchAny: "Match any", // match any
  // the filter editor's controls as a screen reader names them
  dfCondition: (field: string) => `${field} condition`,
  dfWhichDate: (field: string) => `${field}: which date`,
  dfAmount: "How many",
  dfUnit: "Days, weeks or months",
  dfAgoOrAhead: "Ago or from now",
  dfFrom: "from",
  // filter presets
  presetBuiltinHeading: "Built-in", // built-in heading
  presetUserHeading: "Saved", // saved heading
  presetNamePlaceholder: "Preset name…", // preset name
  presetSave: "Save", // save
  presetClear: "Clear filters", // clear filters
  presetDelete: "Delete preset", // delete preset
  presetNoDates: "No dates (no bar)", // no dates (no bar)
  presetUnassigned: "Unassigned", // unassigned
  // name (text) filter
  fieldName: "Name", // Name
  textOpContains: "contains", // contains
  textOpNotContains: "does not contain", // does not contain
  textOpStartsWith: "starts with", // starts with
  textOpEndsWith: "ends with", // ends with
  // status groups (Wrike's four)
  fieldStatusGroup: "Status group", // Status group
  sgActive: "Active", // Active
  sgCompleted: "Completed", // Completed
  sgDeferred: "Deferred", // Deferred
  sgCancelled: "Cancelled", // Cancelled
  setStatusGroup: "Group", // the group field in settings
  setNoCompletedStatus: "No status belongs to the Completed group, so the Completed preset always comes back empty.", // warning when Completed is empty
  presetCompleted: "Completed", // Completed
  // task kinds, icons, colours, assignees (multi-valued)
  newTaskKindAria: "New task as…", // new task of a chosen kind
  kindNote: "Note",
  kindKanban: "Kanban board",
  kindCanvas: "Canvas",
  menuChangeIcon: "Change icon…",
  menuResetIcon: "Reset icon",
  searchIcons: "Search icons…",
  customColor: "Custom color…",
  addAssigneePlaceholder: "Add an assignee…",
  removeAssigneeAria: "Remove assignee",
  confirmDeleteCanvas: (file: string) => `Its canvas “${file}” will be deleted too.`, // its canvas goes too
  confirmDeleteStatus: (label: string, used: number) => `Delete the status “${label}”?` + (used ? (used === 1 ? " 1 note uses it. It keeps the value but loses its colour and group." : ` ${used} notes use it. They keep the value but lose its colour and group.`) : ""),
  // feedback, dependencies, drops, display
  workingOn: (n: number) => `Updating ${n} tasks…`, // several files being updated
  noMatches: "No tasks match the current filters.", // filters hide every task
  linkHint: "Drag to another bar to link", // dependency handle hint
  fieldDeps: "Depends on", // the panel's predecessors row
  addDependency: "Add dependency…",
  dropSubtask: (name: string) => `Make subtask of “${name}”`, // what a drop will do
  dropMove: (folder: string) => `Move to “${folder}”`,
  headingCount: (o: number, r: number, b: number, l: number, u: number) => [`${o} open`, r ? `${r} in progress` : "", b ? `${b} blocked` : "", l ? `${l} overdue` : "", u ? `${u} urgent` : ""].filter(Boolean).join(" · "),
  headingAlerts: (r: number, b: number, l: number, u: number) => [r ? `${r} in progress` : "", b ? `${b} blocked` : "", l ? `${l} overdue` : "", u ? `${u} urgent` : ""].filter(Boolean).join(" · "), // the problem counts a heading shows
  workdaysUnit: "workdays",
  depFS: "FS · after it finishes",
  depSS: "SS · starts with it",
  depFF: "FF · finishes with it",
  inLane: (n: string) => `Lane: ${n}`, // a heading's counts: open, in progress, blocked, overdue, urgent
  nextUp: (n: string, d: string) => `next: ${n} ${d}`,
  cardsShort: (d: number, t: number) => `${d}/${t} steps`,
  allCards: (n: number) => `All ${n} steps`,
  cardStale: "The board changed, so it was read again. Check the step once more.", // the board changed since the panel drew it and the card isn't there
  stepDoneByLane: (lane: string) => `Done: it is in ${lane}. Untick to reopen it.`, // a step that counts as done because it sits in the Done lane, though unticked on the board
  setCardViewName: "Kanban cards in the details panel",
  setCardViewDesc: "Checking a card there writes it to the Kanban note.",
  setCardViewList: "Checklist by lane",
  setCardViewBoard: "Side-by-side lanes, like Kanban",
  setExecPositionName: "Steps in the details panel",
  setExecPositionTop: "Right under the title",
  setExecPositionBottom: "After the fields",
  nextStep: (n: string) => `Next step: ${n}`, // a parent's next subtask
  nowStep: (n: string) => `Current step: ${n}`, // the kanban card being worked on now
  excResume: "Resume",
  boardCue: "Steps",
  stepsAllDone: "All steps done", // a Kanban task's cue once every step is ticked while the task is still open
  markAs: (s: string) => `Mark as ${s}`, // the button that closes it
  statusBySteps: (s: string) => `Its steps have started, so it stays ${s}.`, // a pick refused: its steps have started
  attStuck: (steps: string, n: number) => `${n === 1 ? "Blocked step" : `${n} blocked steps`}${steps ? `: ${steps}` : ""}`, // held up on steps in its Blocked lane
  stuckLabel: (n: number) => (n === 1 ? "Step" : `${n} steps`), // the same on a card, before the steps' names
  openBoard: "Open Kanban",
  openBoardHint: "Open execution board",
  attBlocked: "Blocked",
  attSince: (what: string, d: string, n: number) => `${what} since ${d}${n > 0 ? ` (${n} ${n === 1 ? "workday" : "workdays"})` : ""}`, // "Blocked since Sun 29 Nov (5 workdays)"
  blockedFor: (n: number) => (n > 0 ? `${n} ${n === 1 ? "workday" : "workdays"}` : "today"), // a blocked card's age, before what it waits for
  fieldAttention: "Attention",
  presetOverview: "Overview",
  layoutPeople: "People", // the layout with one card per person
  presetAttention: "Attention",
  execComplete: (d: number, t: number) => `${d} of ${t} complete`,
  interruptedBy: (n: string) => `Interrupted by ${n}`,
  resumeTask: (n: string) => `Resume ${n}`,
  readOnlyHint: "Read only",
  readOnlyNotice: "You can only read this room (Vault Rooms), so nothing was changed.",
  readOnlyPanel: "You can only read this room (Vault Rooms), so this task can’t be changed here.",
  presetUpcoming: "Upcoming 2 weeks",
  pickInterruptTitle: "What does this interrupt?",
  pickNone: "Don’t link",
  fieldPriority: "Priority",
  boardAsMarkdown: "The Kanban plugin isn’t enabled, so the board opened as Markdown. Each ## heading is a lane; move list items to reorder cards.",
  viewIsLocal: "View settings (grouping, filters, columns, expanded rows) are saved in this device’s plugin settings and aren’t shared. Editing a task changes its note.",
  cardsChecked: (d: number, t: number) => `${d} of ${t} steps done`,
  pickInterruptBody: (n: string) => `${n} has work in progress. Pick the task this urgent work interrupts: it will offer Resume when this is done. Its status and board don’t change.`,
  sharedWith: (n: string) => ` (shared with ${n})`,
  attOverdue: (d: string) => `Overdue: due ${d}`,
  // a task against its plan (shown only once it has slipped)
  fieldDeviation: "Deviation",
  lateAsk: "Why is it late?", // the reason field of an overdue task
  slipAsk: "Why did it slip?", // the reason field of a task extended or finished after its plan
  plannedOn: (d: string) => `planned ${d}`, // "planned Thu 3 Dec"
  extendedTimes: (n: number) => (n === 1 ? "extended once" : n === 2 ? "extended twice" : `extended ${n} times`), // "extended twice"
  extendedTag: (n: number) => (n === 2 ? "Extended twice" : `Extended ${n} times`), // the same on a card
  doneLate: (d: string, n: number) => `done ${d}, ${n} ${n === 1 ? "workday" : "workdays"} late`, // "done Mon 14 Dec, 7 workdays late"
  workdaysLate: (n: number) => `${n} ${n === 1 ? "workday" : "workdays"} late`, // a finished line in the report
  blockerAsk: "What is it waiting for?", // the blocker field's placeholder and label
  stillHeld: (steps: string, n: number) => `Still held up on ${n === 1 ? "a step" : `${n} steps`}: ${steps}. Tick ${n === 1 ? "it" : "each"} once it clears.`, // a Kanban task left a blocked status with steps still in its Blocked lane
  attDependency: (p: string) => `Waits on ${p}: the dates break the dependency`,
  attResume: (n: string) => `Ready to resume (finished: ${n})`,
  attSubtask: (n: string, r: string) => `Subtask ${n}: ${r}`,
  interruptsWhat: (n: string) => `Interrupts ${n}`,
  excUrgent: "Urgent", // exception tags
  excOverdue: "Overdue",
  excDependency: "Date clash",
  excInterrupted: "Interrupted",
  menuMarkUrgent: "Mark as urgent",
  menuClearUrgent: "Clear urgent",
  presetMyWork: "My work",
  layoutAria: "Layout", // the layout switch (timeline, board, team)
  layoutTimeline: "Timeline",
  layoutBoard: "Board",
  exportTimelineOnly: "The export draws the timeline: switch this tab to Timeline first.", // only the timeline exports
  hideOlder: (n: number) => `Hide ${n} older`,
  hideLater: (n: number) => `Hide ${n} later`,
  olderDone: (n: number) => `Show ${n} older`, // a board's finished column: show the older cards
  teamNow: "Now",
  teamNext: "Next",
  teamMore: (n: number) => `Show ${n} more`,
  linkedToYou: (names: string) => `Linked to your work: ${names}`, // linked to my work by a dependency
  waitsOnYou: "waits on you", // someone else's task waits on mine
  youWaitOn: "you wait on it", // my task waits on someone else's
  olderHint: (d: string) => `Finished before ${d} (the sprint’s start, or two weeks ago)`, // the Timeline's folded past work
  sprintHint: "The current sprint: a note tagged #sprint (or #ספרינט) whose dates include today (its name carries the goal). Days count workdays (the non-working days in settings are skipped); done counts the whole team’s sprint work, as the Board shows it. Click to open it. The bar fills with the work done; its mark is today.",
  sprintLine: (d: number, n: number, done: number, total: number) => `day ${d} of ${n} · ${done} of ${total} done`,
  reportTitle: "Status report", // the status report for a manager (health, headline, sections from the board)
  reportShort: "Report", // its toolbar button (team lead tools)
  reportHealth: "How is it going?",
  reportHealthHint: "Optional. The report opens with it.", // under the three health words while none is picked or pointed at
  healthOnTrack: "On track",
  healthAtRisk: "At risk",
  healthOffTrack: "Off track",
  healthOnTrackDesc: "We will meet the goal as planned.",
  healthAtRiskDesc: "We can meet it if a risk is handled.",
  healthOffTrackDesc: "We will miss it unless something changes.",
  reportHeadline: "Headline",
  reportHeadlineHint: "What should your manager know first?",
  reportCopy: "Copy report",
  reportCopied: "Status report copied. Paste it into a note or a message.",
  reportAttention: "Needs attention",
  reportProjects: "Projects",
  reportProject: "Project", // the projects table's first column
  reportAsks: "What I need from you", // what the leader needs from the manager: a field of the dialog and a section of the report
  reportAsksHint: "One per line: a decision, an approval or help, and by when. Left empty, the report says you need nothing.",
  reportAsksNone: "nothing this time.", // the report's line when the leader asks for nothing
  reportAsked: (d: string) => `open since ${d}`, // an ask still open from an earlier report: since when
  reportOptimism: (n: number) => `${n === 1 ? "1 task needs" : `${n} tasks need`} attention: say why in the headline.`, // under "On track" while tasks need attention: say why, so the health is believed
  reportPreview: "As your manager will read it", // the preview's caption
  reportPreviewPage: (note: string) => `Your Confluence page, from ⁨${note}⁩`, // the same, with Confluence chosen and a page template set
  reportChanges: (d: string) => `Changes since ${d}`, // the switch adding what changed since an earlier report
  reportChangesHint: "Adds one line of what changed since that report, with the details folded under it, and marks new problems.",
  reportCompareHint: "Pick the report to compare with", // the day in the switch, a menu of the earlier reports
  reportChangesNone: "Shows what changed since the last report, from your next report on.", // the switch before any report was sent from this computer
  reportCopyAs: "Copy as",
  reportMarkdown: "Markdown",
  reportConfluence: "Confluence",
  reportConfluenceHow: "In the Confluence editor, click where the report goes (inside your macro), press Ctrl+Shift+D, paste and choose Insert.",
  reportCopiedConfluence: "Copied for Confluence. In the editor: Ctrl+Shift+D, paste, Insert.",
  reportPageHow: "Copy gives this page. In Confluence, open the page to fill, press Ctrl+Shift+D, paste and choose Insert.",
  reportNoTemplate: (path: string) => `No page template at "${path}" (Settings → Team lead tools → Confluence page template), so this is the standard report.`,
  reportSave: (f: string) => `Save to ⁨${f}⁩`,
  reportLang: "Words", // the choice of the report's words (the interface stays English)
  reportLangEn: "English",
  reportLangHe: "עברית",
  reportCarried: (n: number, d: string) => `${n === 1 ? "1 ask is" : `${n} asks are`} still open from ${d}. Delete a line once it is answered.`, // asks still open from the last report, already in the field
  reportMissing: (l: string) => `No reason yet for ${l}. Your manager will ask.`, // attention items without a reason yet, named before the report goes out
  reportAskWho: (n: string) => `ask ${n}`,
  reportNoOwner: "nobody's",
  reportSuggest: "Suggest a headline", // the headline suggestion (the plan assistant's server)
  reportSuggesting: "Writing…",
  reportSuggestFailed: (w: string) => `No suggestion: ${w}`,
  reportSentSaved: (p: string) => `Saved as ${p}. It stays as saved: Copy gives the same report.`, // the dialog once the report is saved: it stays as saved
  reportSentCopied: "Copied. It stays as copied: Save and Copy give the same report.",
  reportDone: "Done",
  reportWas: (h: string) => `was ${h}`, // the health of the last report, beside today's
  reportNew: "new", // the mark on a problem that is new since the last report
  changeSince: (d: string) => `Since ${d}:`,
  changeTitle: (d: string, n: number) => `What changed since ${d} (${n})`,
  changeNone: "no changes",
  changeReopened: "reopened",
  changeDueRemoved: (d: string) => `due date removed (was ${d})`,
  changeDueSet: (d: string) => `due date set to ${d}`,
  changeOwners: (people: string) => `previous owners · ${people}`,
  changeCount: (k: ChangeWord, n: number) => {
    switch (k) {
      case "done": return `${n} done`;
      case "problem": return n === 1 ? "1 new problem" : `${n} new problems`;
      case "solved": return `${n} solved`;
      case "moved": return n === 1 ? "1 date changed" : `${n} dates changed`;
      case "updated": return n === 1 ? "1 task updated" : `${n} tasks updated`;
      case "added": return `${n} added`;
      case "dropped": return `${n} dropped`;
    }
  },
  changeGroup: (k: Exclude<ChangeWord, "done">) => {
    switch (k) {
      case "problem": return "New problems";
      case "solved": return "Solved";
      case "moved": return "Dates changed";
      case "updated": return "Reopened or reassigned";
      case "added": return "Added";
      case "dropped": return "Dropped";
    }
  },
  changeWas: (w: string) => `was ${w}`,
  changeUnblocked: "blocker cleared · still overdue", // solved: blocked and overdue then, still overdue now
  changeDue: (from: string, to: string, n: number) => `due ${from} → ${to}${n ? ` (${n > 0 ? "+" : "−"}${Math.abs(n)} ${Math.abs(n) === 1 ? "workday" : "workdays"})` : ""}`,
  changeCancelled: "cancelled",
  changeGone: "no longer on the board",
  // Insights (team lead tools): how a period went against its plan
  layoutInsights: "Insights",
  insPlanOf: (d: string) => `Plan of ${d}`,
  insNoPlan: "No saved plan",
  insCaptionPlan: (d: string, n: number) => `Against the plan you exported on ${d} · ${n} tasks`,
  insCaptionNoPlan: "No plan was saved for this period: each task is measured against its own planned date, and work added after the plan can't be told apart. Export the work plan when a period starts.",
  insExport: "Export",
  insExportHint: "Plan vs actual as a PowerPoint deck, with a facts note beside it",
  insOnTime: "on time",
  insOnTimeOf: (a: number, b: number, over: boolean) => `${a} of ${b} ${over ? "due in the period" : "due so far"}`,
  insNothingDue: "Nothing has come due yet",
  insStrip: "The plan, a cell per task", // the plan's strip, a cell per task (its accessible name)
  insKey: (k: "onTime" | "late" | "missed" | "dropped" | "open" | "added" | "extra") => ({ onTime: "on time", late: "finished late", missed: "not done by its date", dropped: "dropped", open: "not due yet", added: "added after the plan", extra: "done outside the plan" })[k], // after a count: "6 on time"
  insAvgSlip: (d: number) => `+${d} workdays on average`,
  insOverdueNow: (n: number) => `${n} overdue now`,
  insFindAgain: "Ask again",
  insPeople: "People",
  insProjects: "Projects",
  insOutcome: (o: "onTime" | "late" | "carried" | "dropped" | "open" | "added" | "extra" | "overdue") => ({ onTime: "On time", late: "Late", carried: "Carried over", dropped: "Dropped", open: "Open", added: "Added", extra: "Done outside the plan", overdue: "Overdue" })[o],
  insSlips: "What slipped",
  insNoSlips: "Nothing slipped. Every task that came due was done on time.",
  insNoReason: "No reason yet",
  insWithoutReason: (n: number) => `${n} without a reason`,
  insExtended: (n: number) => `${n} extended more than once`, // tasks whose due date was pushed out more than once
  insSlipDays: (n: number) => `+${n} ${n === 1 ? "workday" : "workdays"}`,
  insCauses: "Why it slipped",
  insCausesDesc: "Your assistant can group the reasons into causes and suggest steps for next period.",
  insFindCauses: "Find causes and next steps",
  insFindHint: "Sends these tasks and their reasons to the AI server in settings, which groups the reasons into causes and suggests what to change next period.",
  insThinking: "Reading the reasons…",
  insDraft: "A draft from your assistant. Check it against the tasks before you share it.",
  insFailed: (w: string) => `The assistant couldn't answer: ${w}`,
  insConnectAi: "Set an AI server in settings to have these grouped into causes, with steps for next period.",
  insEmpty: (p: string) => `Nothing is planned in ⁨${p}⁩ yet.`,
  insEmptyDesc: "Tasks with dates in this period show here.",
  insShowAll: (n: number) => `Show all ${n}`,
  insCopy: "Copy",
  insCopied: "Copied. Paste it into a note or a message.",
  // the quiet mark on a mission's card (team lead tools), and the same day in its owner's details
  quietLabel: (n: number) => `No update in ${n} workdays`,
  quietHint: (d: string, n: number) => `Nothing new since ${d} (${n} workdays): no step added, changed or ticked, and no update written. Worth asking at the stand-up whether something is stuck.`,
  quietNever: "Nothing new yet: no step added, changed or ticked, and no update written.",
  quietNone: "No update yet",
  quietSince: (d: string, n: number) => `No update since ${d} (${n} workdays)`,
  // the step line's word before the step: being worked on, the next to take, or what the whole task waits for
  cueNow: "Now",
  cueNext: "Next",
  cueWaiting: "Waiting",
  you: "You", // marks your own card on People
  filterButton: "Filter", // the toolbar's Filter button
  showOlder: (n: number) => `Show ${n} older finished`, // the Filter menu: show the Timeline's older finished work
  olderShown: (n: number) => `${n} older finished shown`, // its chip in the filter row while shown
  // needs detail: open tasks whose note is still empty
  presetNeedsDetail: "Needs detail",
  fieldDetail: "Detail",
  detailMissing: "Not written yet",
  // team lead tools, kept on this computer
  setLeadHeading: "Team lead tools on this computer",
  setLeadName: "Team lead tools",
  setLeadDesc: "The status report (with a Report button), Insights, the work plan and plan vs actual decks, the plan assistant and the quiet mark. Off, none of them shows. Kept on this computer only, so settings copied to the team never turn them on.",
  setReportFolderName: "Reports folder",
  setReportFolderDesc: "Where Save puts each status report, as a dated note. Use a folder only you and your manager share, such as a Vault Rooms room of the two of you.",
  setConfluencePageName: "Confluence page template",
  setConfluencePageDesc: "Optional. A note holding your team's own report page as Confluence wiki markup with $fields (the note's first code block). Each copy for Confluence is then that page, filled from the board; without one it is the standard report. The README lists the fields.",
  setConfluenceName: "Confluence macro",
  setConfluenceDesc: "Optional. The name of the macro your report sits in on its Confluence page (a right-to-left text macro, say), as its wiki markup writes it. Each copy for Confluence is then wrapped in it, so it pastes anywhere in one step.",
  // the plan assistant (an AI chat on the team's own server)
  setAiHeading: "AI assistant",
  setAiDesc: "Chat with the board: ask about projects, tasks and statuses, get summaries, and have changes proposed for you to apply. It talks only to the server set here, an OpenAI-compatible chat server on your network (Ollama, vLLM, llama.cpp), sending it the board's tasks as it looks them up; nothing else leaves this computer.",
  setAiUrlName: "Server URL",
  setAiUrlDesc: "The server's OpenAI-compatible address, usually ending in /v1.",
  setAiModelName: "Model",
  setAiModelDesc: "A model that can call tools, such as gpt-oss:20b or qwen3:14b. Check connection lists the server's models.",
  setAiKeyName: "API key",
  setAiKeyDesc: "Only if the server asks for one. Kept in this computer's secure storage, not in the vault.",
  setAiCheckName: "Check connection",
  setAiCheckDesc: "Asks the server for its models, then tries a short chat with the tools, and the embeddings when set.",
  setAiCheckButton: "Check",
  aiChecking: "Checking…",
  aiCheckModels: (m: string[]) => (m.length ? `The server answered; it lists ${m.length === 1 ? "1 model" : `${m.length} models`}: ${m.slice(0, 8).join(", ")}${m.length > 8 ? ", …" : ""}.` : "The server answered; it lists no models."),
  aiCheckNoModel: (model: string, m: string[]) => `The server doesn't list ${model}. It has: ${m.slice(0, 8).join(", ")}${m.length > 8 ? ", …" : ""}.`,
  aiCheckChat: (model: string, s: number) => `${model} answered a chat with the tools in ${s.toFixed(1)} s.`,
  aiCheckEmbed: (model: string, n: number) => `${model} makes embeddings (${n} numbers each).`,
  aiCheckFailed: (what: string, msg: string) => `${what} failed: ${msg}`,
  aiCheckModelsWhat: "The model list",
  aiCheckChatWhat: "The chat",
  aiCheckEmbedWhat: "The embeddings",
  aiEmpty: "an empty answer",
  aiBadJson: (field: string, msg: string) => `${field} isn't valid JSON: ${msg}`,
  setAiInstructionsName: "Team instructions",
  setAiInstructionsDesc: "Added after the assistant's built-in instructions: what it can't see on the board, such as your terms, priorities or how to answer. Keep it short: it is sent with every question.",
  setAiInstructionsPlaceholder: "For example: Ops is the infrastructure team. In summaries for management, lead with risks.",
  setAiAdvancedName: "Advanced connection settings",
  setAiAdvancedDesc: "Endpoints, search by meaning (embeddings), extra request fields and headers, and the time limit, for servers set up differently.",
  setAiApiName: "API",
  setAiApiDesc: "How to talk to the server: Chat Completions, which every OpenAI-compatible server offers, or the newer Responses API, which some also offer (OpenAI, vLLM, recent llama.cpp).",
  aiApiChat: "Chat Completions",
  aiApiResponses: "Responses",
  setAiChatPathName: "Chat endpoint",
  setAiChatPathDesc: "A path under the server URL, or a full URL: /chat/completions or /responses, by the API; Ollama's own API is /api/chat.",
  setAiEmbedModelName: "Embeddings model",
  setAiEmbedModelDesc: "Optional. When a search matches no task's words, the assistant finds the closest tasks by meaning, also across Hebrew and English. Use an embeddings model, such as bge-m3 or nomic-embed-text.",
  setAiEmbedPathName: "Embeddings endpoint",
  setAiEmbedPathDesc: "A path under the server URL, or a full URL. OpenAI-compatible servers use /embeddings; Ollama's own API is /api/embed.",
  setAiBodyName: "Extra request fields",
  setAiBodyDesc: 'A JSON object added to every chat request, for options your server takes, such as {"max_tokens": 2048}. It can replace the default temperature (0.2), but not the conversation or the tools.',
  setAiHeadersName: "Extra headers",
  setAiHeadersDesc: 'A JSON object of HTTP headers. Write {key} where the API key goes, as in {"api-key": "{key}"}; without it, the key is sent as a bearer token. Keep secrets in the API key field: these are saved in the vault.',
  setAiTimeoutName: "Time limit",
  setAiTimeoutDesc: "Seconds to wait for each answer before giving up.",
  aiTitle: "Plan assistant",
  aiOpen: "Ask the plan assistant",
  aiAbout: (board: string) => `About the board “${board}”`,
  aiPlaceholder: "Ask about the plan, or ask for a change…",
  aiSend: "Send",
  aiNew: "New chat",
  aiThinking: "Thinking…",
  aiSetup: "Set the AI server in Settings → Task Gantt → AI assistant.",
  aiOpenSettings: "Open settings",
  aiNoBoard: "Open a board first: the assistant answers about the board you used last.",
  aiSuggestions: ["What needs attention, and why?", "Summarize this sprint for my manager", "Who is working on what?", "Delay the overdue tasks by two workdays"],
  aiProposal: "Proposed changes",
  aiFollows: "follows its dependency",
  aiWaitingFor: "Waiting for",
  aiApply: "Apply",
  aiDiscard: "Discard",
  aiApplied: (n: number) => `Applied to ${n === 1 ? "1 task" : `${n} tasks`}. Ctrl+Z on the board undoes it.`,
  aiDiscarded: "Discarded.",
  aiBoardClosed: "Not applied: that board has been closed. Open it and ask again.",
  aiBoardChanged: "Not applied: a task in this proposal has changed since (or was renamed or removed). Ask again to get a proposal from how things stand now.",
  aiNotApplied: "Not applied: the board could not write the change.",
  aiNoAnswer: "The model sent an empty answer. Try asking again, or more narrowly.",
  aiUndoLabel: "Changes from the assistant",
  aiError: (msg: string) => `The AI server answered with an error: ${msg}`,
  aiNoTools: "This model can't call tools, so it can't look at the board. Pick one that can, such as gpt-oss or Qwen 3.",
  aiTooLong: "Stopped after several lookups without an answer. Try asking more narrowly.",
  aiTimeout: "The AI server didn't answer within the time limit. Check that it's running and reachable from this computer, or raise the limit in Settings → AI assistant.",
  // the work plan export
  workPlanExport: "Export work plan (PPTX)…",
  workPlanPick: "Which period?",
  workPlanPeriod: (quarter: boolean, n: number, year: number, months: string) => `${quarter ? "Quarter" : "Half"} ${n}, ${year} (${months})`,
  workPlanFailed: "Couldn't export the work plan",
  workPlanEmpty: "No dated tasks fall in that period, so there is nothing to plan.",
  laterTodo: (n: number) => `Show ${n} later`, // a board's open column: show the cards starting later
  teamIdle: "Nothing in progress",
  pickRoom: "Create the task in which shared folder?", // the shared folder a new task goes in
  notShared: "not shared",
  noStatus: "No status", // the column of cards without a status
  whoAreYou: "Which one is you? Your card comes first, and work linked to yours is marked.", // pick who uses this device
  doneSince: (d: string) => `Done since ${d}`, // done since the last daily scrum (that weekday)
  stepsSince: (n: number, d: string, c: string) => `${n} step${n === 1 ? "" : "s"} done since ${d}: ${c}`,
  stepsDone: (n: number) => `${n} step${n === 1 ? "" : "s"}`, // a card's mark: steps done since last time
  setMeName: "Your name on this device",
  setMeDesc: "The assignee of the “My work” preset; the People layout also puts your card first and marks others’ tasks linked to yours by a dependency. Stored on this device only, never synced.",
  dropTag: (tag: string) => `Add #${tag}`,
  dropAssign: (name: string) => `Assign to ${name}`,
  zoomDay: "Day",
  zoomWeek: "Week",
  zoomMonth: "Month",
  zoomFit: "Fit",
  menuMakeSubtask: "Make subtask of…",
  menuMoveToFolder: "Move to folder…",
  menuDetach: "Detach from parent",
  close: "Close",
  previous: "Previous",
  next: "Next",
  expand: "Expand",
  collapse: "Collapse",
  collapseAll: "Collapse all headings",
  expandAll: "Expand all headings",
  folderOnly: "Available when grouped by folder, with Flat off", // only when grouped by folder
  optDisplay: "Display", // the Display menu
  optArrows: "Dependency arrows", // show dependency arrows
  optTagLabels: "Tags on bars", // show tags on the bars
  optTimeline: "Timeline", // Display menu heading: arrows, tags, progress line
  optRows: "Rows", // Display menu heading: flat, roll up, empty folders
  exportPng: "Export as PNG",
  exportDone: (path: string) => `Exported to ${path}`,
  exportOpen: "Open",
  exportFailed: "Couldn't export the PNG",
  kanbanProgress: (done: number, total: number) => `${done} of ${total} steps done`,
  // undo
  nothingToUndo: "Nothing to undo",
  undone: (label: string) => `Undone: ${label}`,
  undoReschedule: (name: string) => `Reschedule “${name}”`,
  undoSubtask: (name: string) => `Make “${name}” a subtask`,
  undoDetach: (name: string) => `Detach “${name}”`,
  undoAddTag: (name: string, tag: string) => `Tag “${name}” with #${tag}`,
  cycleBlocked: "Can't make a subtask: that would create a cycle",
  nameTaken: (name: string) => `A task named “${name}” already exists here`,
  undoAddDep: (type: string) => `Add dependency (${type})`,
  undoRemoveDep: (type: string) => `Remove dependency (${type})`,
  undoEdit: (name: string) => `Edit “${name}”`, // a field or body edit
  undoRename: (name: string) => `Rename “${name}”`,
  undoCreate: (name: string) => `Create “${name}”`,
  undoDelete: (name: string) => `Delete “${name}”`,
  undoRemoveTag: (name: string, tag: string) => `Remove #${tag} from “${name}”`,
  // redo
  redoAria: "Redo (Ctrl+Shift+Z)",
  nothingToRedo: "Nothing to redo",
  redone: (label: string) => `Redone: ${label}`,
  // dependencies
  sfUnsupported: "SF (start-to-finish) dependencies aren't supported. Connect start→start, finish→start or finish→finish instead.",
  depTooltip: (type: string) => `${type} dependency — click × to remove`,
  // date entry
  pickDate: "Pick a date",
  editProgress: "Double-click to edit progress",
  editAssignee: "Double-click to edit the assignee",
  editStatus: "Double-click to edit the status",
  editTags: "Double-click to edit tags",
  removeTagAria: "Remove tag",
  fieldDates: "Dates",
  fieldTime: "Time",
  clearDate: "Clear",
  clearWhich: (d: string) => `Clear ${d.toLowerCase()}`, // the × of one date in the details ("Clear start")
  timeWhich: (d: string) => `${d} time`, // the clock button of one date's time ("Start time")
  // empty state
  emptyMessage: (folder: string) => `No tasks (.md) found under “${folder}”.`,
  // detail panel
  openAsNote: "Open as note",
  fieldStart: "Start",
  fieldDue: "Due",
  fieldStatus: "Status",
  fieldAssignee: "Assignee",
  fieldProgress: "Progress",
  fieldParent: "Parent",
  fieldTags: "Tags",
  addTagPlaceholder: "Add a tag…",
  fieldBody: "Body",
  fieldUpdate: "Update", // the details' one-line update, added to the note as a dated status line
  updateAsk: "What moved · next · blocker",
  updateHint: "Enter adds it to the note as today's status line. People shows the newest one on the card.",
  // delete
  menuDelete: "Delete",
  // color (context menu)
  menuChangeColor: "Change color…",
  menuResetColor: "Reset color (auto)", // folders, back to name-derived
  menuResetTagColor: "Reset to the default color", // tags, back to the default colour
  confirmDeleteTitle: "Delete task",
  confirmDeleteBody: (name: string) => `Delete “${name}”? It will be moved to the trash.`,
  confirmDeleteChildren: "Its subtasks will move to the top level.",
  cancel: "Cancel",
  deletedNotice: (name: string) => `Deleted “${name}”`,
  // new task
  newTaskName: "New task",
  // commands & menus
  ribbonOpen: "Open Gantt",
  commandOpen: "Open Gantt for the current folder",
  menuOpen: "Open as Gantt",
  // settings
  setDefaultFolderName: "Default folder",
  setDefaultFolderDesc:
    "Fallback folder used when no folder is selected. Usually you right-click a folder → Open as Gantt, or select a folder and click the ribbon.",
  setDefaultFolderPlaceholder: "e.g. Projects/Cleanup",
  setTemplateName: "Template for new tasks", // the template for new tasks
  setTemplateDesc: "New note tasks start as a copy of this note, say with Outcome, Done when and Links headings. Keep it outside the boards' folders, or it shows up as a task. Empty: new tasks start empty.",
  setTemplatePlaceholder: "e.g. Templates/Task.md",
  setRecurseName: "Recurse subfolders",
  setRecurseDesc: "Subfolders become groups and the files inside them become tasks.",
  setDefaultZoomName: "Default zoom",
  setDateFormatName: "Date format",
  setTimezoneName: "Timezone",
  setTimezoneDesc: "Timezone (GMT offset) used to display and save times. Changing it converts the display of stored times.",
  setProgressLineColorName: "Progress line color",
  setProgressLineColorDesc: "Color of the line drawn by the Progress line view option.",
  setTimezoneSystem: "System (device setting)",
  setNonWorkingDaysName: "Non-working days",
  setNonWorkingDaysDesc: "Durations and dependency-driven rescheduling count workdays only, skipping these days.",
  setWeekendSatSun: "Saturday & Sunday",
  setWeekendFriSat: "Friday & Saturday",
  setWeekendSun: "Sunday only",
  setWeekendNone: "None (every day is a workday)",
  setAutoScheduleFSName: "Push FS successors automatically",
  setAutoScheduleFSDesc: "When a predecessor slips into an FS (finish→start) successor, move the successor later, keeping its duration.",
  // notifications
  setNotifyHeading: "Notifications (Discord / Slack / Teams)",
  setNotifyDesc: "Sends webhook notifications for the start/due of tasks that have a time of day (only while Obsidian is running; the whole vault is scanned).",
  setWebhookDesc: "Leave empty to disable",
  setNotifyStartName: "Notify on start",
  setNotifyEndName: "Notify on due",
  setLeadsName: "Notification timing",
  leadWeek: "1 week before",
  leadDay: "1 day before",
  leadHour: "1 hour before",
  lead10m: "10 minutes before",
  leadNow: "At the exact time",
  notifyLine: (name: string, kind: "start" | "end", at: string, lead: string) => `⏰ ${name} — ${kind === "start" ? "Start" : "Due"}: ${at} (${lead})`,
  setNotifyTestName: "Send a test message",
  notifyTestMsg: "✅ Test notification from Task Gantt",
  // Google Calendar
  setGcalHeading: "Google Calendar",
  setGcalDesc: "Two-way sync between tasks and a Google calendar (desktop only; uses your own Google Cloud OAuth client).",
  setGcalClientIdName: "OAuth client ID",
  setGcalClientSecretName: "OAuth client secret",
  setGcalCredsDesc: "From your Google Cloud project (OAuth client, Desktop app type). See the README for setup.",
  setGcalAccountName: "Account",
  gcalStatusConnected: "Connected",
  gcalStatusNotConnected: "Not connected",
  setGcalConnect: "Connect",
  setGcalDisconnect: "Disconnect",
  setGcalCalendarName: "Calendar to sync",
  setGcalPushName: "Push tasks to Google Calendar",
  setGcalPullName: "Pull changes from Google Calendar",
  setGcalScopeName: "Sync scope folder",
  setGcalScopeDesc: "Leave empty to use the default folder.",
  setGcalOptInName: "Sync flagged tasks only",
  setGcalOptInDesc: (key: string) => `Only tasks with ${key}: true in their frontmatter are synced. Turn off to sync every dated task in the scope.`,
  setGcalPullIntervalName: "Pull interval (minutes)",
  setGcalDeleteEventName: "Delete the event when its task is deleted",
  setGcalOnEventDeletedName: "When an event is deleted in Google Calendar",
  gcalUnlinkOption: "Unlink the task",
  gcalClearDatesOption: "Unlink and clear the task's dates",
  setGcalSyncNow: "Sync now",
  gcalLastSync: (at: string) => `Last sync: ${at}`,
  gcalSyncDone: "✅ Synced with Google Calendar",
  gcalDesktopOnly: "Google Calendar sync is desktop-only.",
  gcalNeedClient: "Enter the OAuth client ID and secret first.",
  gcalConnectFailed: "⚠️ Google authorization failed (see console)",
  gcalConnectedNotice: "✅ Connected to Google Calendar",
  gcalKeptLocal: (name: string) => `⚠️ ${name}: edited on both sides — kept the newer local version`,
  gcalKeptRemote: (name: string) => `⚠️ ${name}: edited on both sides — kept the newer Google Calendar version`,
  fieldGcal: "Google Calendar",
  gcalOpenEvent: "Open in Google Calendar",
  setStatusesHeading: "Statuses",
  setDeleteTooltip: "Delete",
  setResetTooltip: "Reset to default",
  setAddStatus: "Add status",
  setStatusId: "ID",
  setStatusLabel: "Label",
  setStatusColor: "Color",
  setTagColorsHeading: "Tag colors",
  setAddTagColor: "Add a tag color",
  // Custom field / custom fields
  editCustomField: (label: string) => `Edit ${label}`, // aria label of the cell
  setCustomFieldsHeading: "Custom fields",
  setCustomFieldsDesc: "Turn any frontmatter key into a table column. New columns can be shown or hidden from the gear menu and edited by double-clicking.",
  setCfKey: "Key",
  setCfLabel: "Label",
  setCfType: "Type",
  cfTypeText: "Text",
  cfTypeNumber: "Number",
  cfTypeDate: "Date",
  setAddCustomField: "Add field",
  setCfEmpty: "Fields with an empty key are not shown.", // key is empty
  setCfReserved: (key: string) => `“${key}” is already used by the plugin, so it can't be a column.`, // clashes with a built-in key
  setCfDuplicate: (key: string) => `“${key}” is listed more than once; only the first becomes a column.`, // duplicate
  cfRenameTitle: "Rename the property in your notes too?", // confirm on key change
  cfRenameBody: (count: number, oldKey: string, newKey: string) => `${count} notes have “${oldKey}”. Rename that property to “${newKey}” in those notes as well?`,
  cfRenameSub: "If you don't, the column reads the new key, so the current values stop showing (they stay in your notes). Notes that already have a value under the new key are never overwritten.",
  cfRenameInNotes: "Rename in notes",
  cfRenameSettingOnly: "Only change the column",
  cfRenamed: (count: number) => `Renamed the property in ${count} notes`,
  statusIdRenamed: (count: number) => `Updated the status in ${count} note${count === 1 ? "" : "s"} (Ctrl+Z doesn't undo this)`,
  statusIdSkipped: (count: number, id: string) => `${count} note${count === 1 ? "" : "s"} couldn't be written and still hold the status “${id}”`, // after a status id rename
  bodyKeptOnClipboard: "The note was deleted. The text you typed is on the clipboard.",
  cfRenameSkipped: (count: number, key: string) => `${count} skipped: they already have a value under “${key}”`,
  setDefaultTagColorName: "Default tag color",
  setDefaultTagColorDesc: "Color used for every tag without a color of its own. Reset it to fall back to Obsidian's own tag color.",
  setDefaultTagColorAuto: "Back to Obsidian's tag color",
  setTagColorsPerTag: "Per-tag colors",
  setNoTagColors: "No tags have a colour yet",
  setNoTagsToColor: "No tags left to colour",
  setPickTagPlaceholder: "Search tags",
  confirmDropTagColorTitle: "Remove tag colour",
  confirmDropTagColorBody: (tag: string) => `Remove the colour set for “${tag}”.`,
  confirmDropTagColorSub: "The tag goes back to the default colour. This can't be undone.",
  confirmDropTagColorOk: "Remove colour",
  setKeysHeading: "Frontmatter keys",
  // column reordering and the settings tab's column list
  colMoveUp: (name: string) => `Move “${name}” up`,
  colMoveDown: (name: string) => `Move “${name}” down`,
  setColumnsHeading: "Table columns",
  setColumnsDesc: "Shown columns are listed in table order; hidden ones stay below, greyed out. The task name always comes first. Use the arrows to reorder.",
  setColumnWidth: "Width (px)",
  setColumnShown: "Show in the table",
  // automatic status by date
  setAutoStatusHeading: "Automatic status",
  setAutoStatusName: "Update status by date",
  setAutoStatusDesc: "Sets each task's status from its dates, counting today in the Timezone above: before its start date, the first not-started status (To do); from its start through its due date (from its start on, with no due date), the started status (In progress); after its due date, the finished status (Done). Tasks move back too when their dates move. A status already of the right kind stays (another in-progress status, any completed one), and tasks in a deferred or cancelled status, without dates, or disabled are never touched. A status you set by hand, or an Undo, wins: that task is left alone until its dates change. Turning this on aligns every dated task once. Runs when a board opens, when the day changes and after settings are saved; one Undo reverts a run.",
  setAutoStatusStarted: "Started status",
  setAutoStatusFinished: "Finished status",
  setAutoStatusNotStarted: "Counts as not started",
  autoStatusLabel: "Status by date", // the undo entry's name
  autoStatusDone: (n: number) => (n === 1 ? "Updated the status of 1 task by date" : `Updated the status of ${n} tasks by date`),
  menuMoveUp: "Move up", // move a row up among its siblings
  menuMoveDown: "Move down",
  menuDisable: "Disable task", // disable a task (greyed, listed last)
  menuEnable: "Enable task",
  dropReorder: "Place here", // dropping on a row's edge reorders
};
type Strings = typeof STRINGS;

// the UI strings
export function t(): Strings {
  return STRINGS;
}

// a status group's label, shared across the UI
export function statusGroupLabel(g: StatusGroup): string {
  const s = t();
  switch (g) {
    case "active": return s.sgActive;
    case "completed": return s.sgCompleted;
    case "deferred": return s.sgDeferred;
    case "cancelled": return s.sgCancelled;
  }
}
