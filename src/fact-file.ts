import type { Vault } from "obsidian";

export function validFactsPath(path: string): boolean {
  return /^[^\\:*?"<>|\x00-\x1f]+\.json$/i.test(path) && path.split("/").every(p => !!p && p !== "." && p !== "..") &&
    !/^\.obsidian\/|^\.claude\/|^\.git\//i.test(path);
}

// Never replace a pre-existing JSON document that belongs to someone else.
export async function saveFacts(vault: Vault, path: string, text: string): Promise<void> {
  if (!validFactsPath(path)) throw Error("Choose a vault-relative JSON path for board facts.");
  const adapter = vault.adapter;
  if (await adapter.exists(path)) {
    const previous = await adapter.read(path);
    if (previous === text) return;
    // an empty file is taken as ours (a write cut short); anything else that isn't our facts is left alone
    if (previous.trim() && JSON.parse(previous).kind !== "task-gantt/board-facts") throw Error("The chosen file contains other data.");
  }
  let parent = "";
  for (const part of path.split("/").slice(0, -1)) {
    parent = parent ? parent + "/" + part : part;
    if (!(await adapter.exists(parent))) await adapter.mkdir(parent);
  }
  await adapter.write(path, text);
}
