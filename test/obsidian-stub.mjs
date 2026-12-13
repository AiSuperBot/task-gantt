// minimal obsidian stub for tests
export class App {}
export class TFile {}
export class TFolder {}
export function normalizePath(p) {
  return p;
}
// tag stub (collectTasks isn't exercised in tests)
export function getAllTags() {
  return null;
}
export function parseFrontMatterTags() {
  return null;
}
// stubs for UI helpers columns.ts imports; tests never paint
export function setIcon() {}
export class Notice {}
export function getIconIds() {
  return [];
}
export const moment = { locale: () => "en" };
// stubs for the APIs linkui.ts imports
export class Component {}
export const Keymap = { isModEvent: () => false };
export function prepareFuzzySearch() {
  return () => null;
}
// stubs for the API popover.ts imports for its Esc binding
export class Scope {
  register() {}
}
