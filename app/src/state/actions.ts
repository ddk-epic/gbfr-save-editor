import type { Save } from "gbfr-save-editor";
import { editSteamId, type Draft } from "gbfr-save-editor/edit";
import type { SaveView } from "../view";
import { startAt } from "./navigation";
import {
  applyEdit,
  downloadSave,
  editError,
  loaded,
  loadError,
  loadSave,
  type LoadedSave,
} from "./save";
import { resetSections } from "./sections";
import { clearSelection, select, type RowRef } from "./selection";

export async function openFile(file: File) {
  const result = await loadSave(file);
  if (!result.ok) {
    loadError.set(result.error);
    return;
  }
  resetSections();
  clearSelection();
  loaded.set(result.save);
  loadError.set(undefined);
  editError.set(undefined);
  startAt("save");
}

/** Opens the file picker for a .dat save. */
export function pickFile() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".dat";
  input.onchange = () => {
    const file = input.files?.[0];
    if (file) void openFile(file);
  };
  input.click();
}

/** Runs an edit, then selects the row `selectAfter` picks in the new view, or none. */
export function edit(
  run: (draft: Draft, save: Save) => void,
  selectAfter?: (view: SaveView) => RowRef | undefined,
) {
  const save = loaded.get();
  if (!save) return;
  let next: LoadedSave;
  try {
    next = applyEdit(save, run);
  } catch (error) {
    console.error(error);
    editError.set({
      code: "unexpected",
      message: error instanceof Error ? error.message : String(error),
    });
    return;
  }
  editError.set(undefined);
  loaded.set(next);
  select(selectAfter?.(next.view));
}

/** Sets the Steam ID in the header and the own card. */
export function changeSteamId(id: bigint) {
  const session = loaded.get()?.session;
  if (!session || session.save.header.steamId === id) return;
  edit((draft) => {
    editSteamId(draft, id);
    session.setSteamId(id);
  });
}

export function download() {
  const save = loaded.get();
  if (save) downloadSave(save);
}
