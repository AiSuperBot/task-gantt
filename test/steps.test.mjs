// Tests for steps.ts: completing or reopening a Kanban step is one action, from the details panel (stepAction) and from the Kanban board's save (settleSteps)
import { stepAction, settleSteps, addBlockedStep } from "./steps.mjs";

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

const STATUSES = [
  { id: "todo", label: "To do", color: "#9aa0a6", group: "active" },
  { id: "in-progress", label: "In progress", color: "#3b82f6", group: "active" },
  { id: "blocked", label: "Blocked", color: "#ef4444", group: "deferred" },
  { id: "done", label: "Done", color: "#22c55e", group: "completed" },
];
const CFG = { enabled: false, started: "", finished: "", notStarted: [], fired: {} };
// a board as the Kanban plugin writes one: frontmatter, each lane with a blank line under its heading and three after it, then its settings
const FM = ["---", "kanban-plugin: board", "---", ""];
const SETTINGS = ["", "", "%% kanban:settings", "```", '{"kanban-plugin":"board","show-checkboxes":true}', "```", "%%"];
const lane = (title, ...cards) => [`## ${title}`, "", ...cards, "", "", ""];
const board = (...lanes) => [...FM, ...lanes.flat(), ...SETTINGS].join("\n");
const lineOf = (text, line) => text.split("\n").indexOf(line);
const act = (text, line, card, done, statuses = STATUSES) => stepAction(text, lineOf(text, line), card, done, statuses, CFG);

// ---- the details panel's own tick and untick ----
const example = board(lane("To do", "- [ ] task c"), lane("In progress", "- [ ] task b"), lane("Blocked"), lane("Done", "- [x] task a"));
const ticked = board(lane("To do", "- [ ] task c"), lane("In progress"), lane("Blocked"), lane("Done", "**Complete**", "- [x] task b", "- [x] task a"));
const r1 = act(example, "- [ ] task b", "task b", true);
check("tick: the step moves to the top of Done, ticked, and Done gets Kanban's Complete mark", r1?.text === ticked);
check("tick: the new line is where the step went", r1 && r1.text.split("\n")[r1.line] === "- [x] task b");
const reopened = board(lane("To do", "- [ ] task c"), lane("In progress", "- [ ] task b"), lane("Blocked"), lane("Done", "**Complete**", "- [x] task a"));
check("untick in Done: back to the top of In progress, unticked; the mark stays", act(ticked, "- [x] task b", "task b", false)?.text === reopened);
check("untick in Done without an In progress lane: back to To do", act(board(lane("To do"), lane("Done", "- [x] a")), "- [x] a", "a", false)?.text === board(lane("To do", "- [ ] a"), lane("Done")));
check("tick in Blocked: to Done too", act(board(lane("In progress"), lane("Blocked", "- [ ] wait"), lane("Done")), "- [ ] wait", "wait", true)?.text === board(lane("In progress"), lane("Blocked"), lane("Done", "**Complete**", "- [x] wait")));
const nested = board(lane("In progress", "- [ ] b", "\t- [ ] sub 1", "\t- [x] sub 2 [[Link]]", "- [ ] c"), lane("Done"));
check("tick: the whole card moves, with what is indented under it", act(nested, "- [ ] b", "b", true)?.text === board(lane("In progress", "- [ ] c"), lane("Done", "**Complete**", "- [x] b", "\t- [ ] sub 1", "\t- [x] sub 2 [[Link]]")));
const paragraphs = board(lane("In progress", "- [ ] backup", "    keep the old one", "", "    use the nightly job, keep 14 days", "- [ ] c"), lane("Done"));
check("tick: a card whose content has an empty line between paragraphs moves whole", act(paragraphs, "- [ ] backup", "backup", true)?.text === board(lane("In progress", "- [ ] c"), lane("Done", "**Complete**", "- [x] backup", "    keep the old one", "", "    use the nightly job, keep 14 days")));
const twins = board(lane("In progress", "- [ ] same", "- [ ] same"), lane("Done"));
const second = stepAction(twins, twins.split("\n").lastIndexOf("- [ ] same"), "same", true, STATUSES, CFG);
check("tick: of two steps with the same words, the one ticked moves", second?.text === board(lane("In progress", "- [ ] same"), lane("Done", "**Complete**", "- [x] same")));
check("tick: a step without a checkbox gets one", act(board(lane("To do", "- d"), lane("Done")), "- d", "d", true)?.text === board(lane("To do"), lane("Done", "**Complete**", "- [x] d")));
check("a board with phase lanes and no Done lane ticks in place", act(board(lane("Phase 1", "- [ ] a"), lane("Phase 2")), "- [ ] a", "a", true)?.text === board(lane("Phase 1", "- [x] a"), lane("Phase 2")));
const withCancelled = [...STATUSES, { id: "cancelled", label: "Cancelled", color: "#999999", group: "cancelled" }];
check("a step in a Cancelled lane ticks in place", act(board(lane("Cancelled", "- [ ] x"), lane("Done")), "- [ ] x", "x", true, withCancelled)?.text === board(lane("Cancelled", "- [x] x"), lane("Done")));
const lying = board(lane("In progress"), lane("Done", "- [ ] dropped there"));
check("a step lying unticked in Done: a tick ticks it there and marks the lane", act(lying, "- [ ] dropped there", "dropped there", true)?.text === board(lane("In progress"), lane("Done", "**Complete**", "- [x] dropped there")));
check("a step lying unticked in Done: an untick reopens it", act(lying, "- [ ] dropped there", "dropped there", false)?.text === board(lane("In progress", "- [ ] dropped there"), lane("Done")));
check("stale: nothing when the line holds another step", stepAction(example, lineOf(example, "- [ ] task b"), "task c", true, STATUSES, CFG) === null);
check("a Windows line ending stays", stepAction(example.replace(/\n/g, "\r\n"), lineOf(example, "- [ ] task b"), "task b", true, STATUSES, CFG)?.text === ticked.replace(/\n/g, "\r\n"));
check("an untick drops the ✅ date", act(board(lane("In progress"), lane("Done", "- [x] a ✅ 2026-12-01")), "- [x] a ✅ 2026-12-01", "a ✅ 2026-12-01", false)?.text === board(lane("In progress", "- [ ] a"), lane("Done")));

// ---- the Kanban board's own save: before and after one action ----
const settle = (before, after) => settleSteps(before, after, STATUSES, CFG);
check("board tick in an open lane: finished as a move to Done", settle(example, example.replace("- [ ] task b", "- [x] task b")) === ticked);
check("board untick in Done: finished as a move back to In progress", settle(ticked, ticked.replace("- [x] task b", "- [ ] task b")) === reopened);
const dragged = board(lane("To do", "- [ ] task c"), lane("In progress"), lane("Blocked"), lane("Done", "- [x] task a", "- [ ] task b"));
check("board drag into a Done lane without the mark: ticked where it was dropped, and the lane marked", settle(example, dragged) === board(lane("To do", "- [ ] task c"), lane("In progress"), lane("Blocked"), lane("Done", "**Complete**", "- [x] task a", "- [x] task b")));
const marked = board(lane("In progress", "- [ ] b"), lane("Done", "**Complete**", "- [x] a"));
check("board drag into a marked Done (Kanban ticked it): nothing to do", settle(marked, board(lane("In progress"), lane("Done", "**Complete**", "- [x] a", "- [x] b"))) === null);
check("board drag out of Done, still ticked: unticked where it was put", settle(board(lane("To do"), lane("Done", "- [x] a")), board(lane("To do", "- [x] a"), lane("Done"))) === board(lane("To do", "- [ ] a"), lane("Done")));
check("board drag out of a marked Done (Kanban unticked it): nothing to do", settle(marked, board(lane("In progress", "- [ ] b", "- [ ] a"), lane("Done", "**Complete**"))) === null);
check("board edit of a step's words: nothing to do", settle(example, example.replace("task c", "task c, reworded")) === null);
const oldTick = example.replace("- [ ] task b", "- [x] task b"); // ticked in place by a computer without this version
check("a step already out of place is left as it is while another is edited", settle(oldTick, oldTick.replace("task c", "task c2")) === null && settle(lying, lying.replace("## In progress\n", "## In progress\n\n- [ ] new")) === null);
check("two steps ticked in one save: left as they are", settle(example, example.replace("- [ ] task b", "- [x] task b").replace("- [ ] task c", "- [x] task c")) === null);
check("a board with phase lanes: nothing to do", settle(board(lane("Phase 1", "- [ ] a"), lane("Phase 2")), board(lane("Phase 1", "- [x] a"), lane("Phase 2"))) === null);
check("board tick of the second of two same steps: that one moves", settle(twins, twins.replace(/- \[ \] same(?![\s\S]*- \[ \] same)/, "- [x] same")) === board(lane("In progress", "- [ ] same"), lane("Done", "**Complete**", "- [x] same")));
check("board tick in Done of a step lying there: ticked, and the lane marked", settle(lying, lying.replace("- [ ] dropped", "- [x] dropped")) === board(lane("In progress"), lane("Done", "**Complete**", "- [x] dropped there")));
check("a finished board saved again: nothing more to do", settle(ticked, ticked) === null && settle(ticked, ticked.replace("task c", "task c2")) === null);
check("no lanes: nothing to do", settle("just a note\n", "just a note, edited\n") === null);

// ---- what a task waits for, typed in the details panel, becomes a step in its Blocked lane ----
const wait = (text, step, statuses = STATUSES) => addBlockedStep(text, step, statuses);
check("a reason typed for a board with an empty Blocked lane is its first step", wait(example, "security sign-off") === board(lane("To do", "- [ ] task c"), lane("In progress", "- [ ] task b"), lane("Blocked", "- [ ] security sign-off"), lane("Done", "- [x] task a")));
const held = board(lane("Blocked", "- [ ] first", "  its note"), lane("Done", "**Complete**"));
check("it goes under the steps already held up, after what is written under the last one", wait(held, "second") === board(lane("Blocked", "- [ ] first", "  its note", "- [ ] second"), lane("Done", "**Complete**")));
const HOLD = [...STATUSES, { id: "hold", label: "On hold", color: "#999", group: "deferred" }];
check("a lane with a card limit is found, and one named by a status's id", wait(board(lane("Blocked (2)")), "x") === board(lane("Blocked (2)", "- [ ] x")) && wait(board(lane("hold")), "x", HOLD) === board(lane("hold", "- [ ] x")));
check("with two such lanes the step goes to the lane of the task's own status, else the first", addBlockedStep(board(lane("On hold"), lane("Blocked")), "x", HOLD, "blocked") === board(lane("On hold"), lane("Blocked", "- [ ] x")) && wait(board(lane("On hold"), lane("Blocked")), "x", HOLD) === board(lane("On hold", "- [ ] x"), lane("Blocked")));
check("a step already open in the lane under the same words isn't written twice; a ticked one doesn't count", wait(held, "first") === held && wait(board(lane("Blocked", "- [x] old")), "old") === board(lane("Blocked", "- [x] old", "- [ ] old")));
check("a Windows line ending stays, and the words are one line", wait(example.replace(/\n/g, "\r\n"), " a\n b ") === wait(example, "a b").replace(/\n/g, "\r\n"));
const archive = ["***", "", "## Archive", "", "- [x] long done", ...SETTINGS];
check("the archive and the board's settings stay where they are", wait([...FM, ...lane("To do", "- [ ] a"), ...lane("Blocked"), ...archive].join("\n"), "x") === [...FM, ...lane("To do", "- [ ] a"), ...lane("Blocked", "- [ ] x"), ...archive].join("\n"));
check("no lane named like a blocked status, or no words: nothing to write", wait(board(lane("To do"), lane("Done")), "x") === null && wait(example, "  ") === null && wait("just a note\n", "x") === null);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
