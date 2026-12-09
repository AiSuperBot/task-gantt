// A tick or a drag on the Kanban plugin's own board finishes as one action too (steps.ts): each save a person's action makes on a board passes
// through settleSteps, with the board as it was, before it is written, and the board shows the finished state at once. Kanban saves only what
// is done on this computer's board (a change received from a teammate is read in without a save), so a received change is never acted on again.
// shortcut: wraps Kanban 2.0.51's board state (saveToDisk, getParsedBoard, setState, getAView, parser.boardToMd); where these are missing
// nothing is wrapped, and a tick on Kanban's board stays where it is (still counted as done) until this follows the new version
import type { App } from "obsidian";
import type { StatusDef } from "./types";
import type { AutoStatusConfig } from "./schedule";
import { settleSteps } from "./steps";

interface Board {
  file?: { path: string };
  state?: { data?: { errors?: unknown[] } };
  parser?: { boardToMd?: (state: unknown) => string };
  saveToDisk(): void;
  getParsedBoard(md: string): unknown;
  setState(state: unknown, save?: boolean): void;
  getAView(): { data?: unknown } | undefined;
}

// `wrap` installs it on every kind of board Kanban has made so far (call it again when a board opens); `unwrap` takes it off for good
export function settleKanbanSaves(app: App, rules: () => { statuses: StatusDef[]; autoStatus: AutoStatusConfig }, writable: (path: string) => boolean): { wrap: () => void; unwrap: () => void } {
  const wrapped = new Map<object, () => void>(); // a board kind's prototype → its own save
  let warned = false;
  let off = false;
  const finish = (b: Board) => {
    const before = b.getAView()?.data;
    if (typeof before !== "string" || b.state?.data?.errors?.length || !b.file || !writable(b.file.path)) return;
    const after = b.parser!.boardToMd!(b.state);
    const { statuses, autoStatus } = rules();
    const settled = settleSteps(before, after, statuses, autoStatus);
    if (settled !== null && settled !== after) b.setState(b.getParsedBoard(settled), false);
  };
  const wrap = () => {
    if (off) return;
    const kanban = (app as unknown as { plugins?: { plugins?: Record<string, { stateManagers?: Map<unknown, Board> }> } }).plugins?.plugins?.["obsidian-kanban"];
    for (const b of kanban?.stateManagers?.values() ?? []) {
      const proto = Object.getPrototypeOf(b) as Board;
      if (wrapped.has(proto)) continue;
      if (![proto.saveToDisk, proto.getParsedBoard, proto.setState, proto.getAView, b.parser?.boardToMd].every((f) => typeof f === "function")) {
        if (!warned) console.warn("Task Gantt: this Kanban version isn't known, so a tick on its board stays where it is");
        warned = true;
        continue;
      }
      const save = proto.saveToDisk;
      proto.saveToDisk = function (this: Board) {
        try {
          finish(this);
        } catch (e) {
          console.error("Task Gantt: a step couldn't be moved", e); // the person's own change is still saved, as it was
        }
        return save.call(this);
      };
      wrapped.set(proto, save);
    }
  };
  const unwrap = () => {
    off = true;
    for (const [proto, save] of wrapped) (proto as Board).saveToDisk = save;
    wrapped.clear();
  };
  return { wrap, unwrap };
}
