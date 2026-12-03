import { describe, expect, it } from "vitest";
import { apply } from "../helpers";
import { hashId, SAVE_HASHSEED } from "@gbfr/core";
import { TIP_FLAGS, TIP_KEY } from "@gbfr/journal";
import {
  INFORMATION_DIALOG_KEY,
  INFORMATION_DIALOG_SHOWN,
  TUTORIAL_MENU_FLAGS,
  TUTORIAL_MENU_KEY,
  TUTORIAL_WINDOW_FLAGS,
  TUTORIAL_WINDOW_KEY,
} from "@gbfr/tutorial";
import { canClearHints } from "@gbfr/save";
import { clearHints } from "@gbfr/workflows";
import { draft } from "@gbfr/core/draft";
import { SaveSession } from "@gbfr/core/session";
import { fixtureFile } from "gbfr-save-editor/testing";

const save = () =>
  SaveSession.open(
    fixtureFile({
      0: [[SAVE_HASHSEED, 23]],
      1: [
        [TUTORIAL_WINDOW_KEY, hashId("TU_SETTING")],
        [TUTORIAL_WINDOW_FLAGS, 0],
      ],
      2: [
        [TUTORIAL_WINDOW_KEY, hashId("TU_MAP")],
        [TUTORIAL_WINDOW_FLAGS, 3],
      ],
      3: [
        [TUTORIAL_WINDOW_KEY, hashId("TU_NOT_FOUND")],
        [TUTORIAL_WINDOW_FLAGS, 0],
      ],
      4: [
        [TUTORIAL_MENU_KEY, hashId("TUTORIAL_SETTING")],
        [TUTORIAL_MENU_FLAGS, 0],
      ],
      5: [
        [TIP_KEY, hashId("NOTE_WINDOW_TIPS_127")],
        [TIP_FLAGS, 2],
      ],
      6: [
        [INFORMATION_DIALOG_KEY, 0xa60431d1],
        [INFORMATION_DIALOG_SHOWN, 0],
      ],
      7: [
        [INFORMATION_DIALOG_KEY, 0xddf63b63],
        [INFORMATION_DIALOG_SHOWN, 0],
      ],
      8: [
        [TUTORIAL_MENU_KEY, hashId("TUTORIAL_SMN_EQUIP")],
        [TUTORIAL_MENU_FLAGS, 0],
      ],
      9: [
        [TUTORIAL_MENU_KEY, hashId("TUTORIAL_WEP_STR")],
        [TUTORIAL_MENU_FLAGS, 0],
      ],
    }),
  );

describe("clearHints", () => {
  it("marks found hints as shown and leaves other rows and bits alone", () => {
    const session = save();
    apply(session, (draft) => clearHints(draft));
    const units = session.save.slotData.units;

    expect(units.values(TUTORIAL_WINDOW_FLAGS, 1)).toEqual([1]);
    expect(units.values(TUTORIAL_WINDOW_FLAGS, 2)).toEqual([3]);
    expect(units.values(TUTORIAL_WINDOW_FLAGS, 3)).toEqual([0]);
    expect(units.values(TUTORIAL_MENU_FLAGS, 4)).toEqual([1]);
    expect(units.values(TIP_FLAGS, 5)).toEqual([3]);
    expect(units.values(INFORMATION_DIALOG_SHOWN, 6)).toEqual([1]);
    expect(units.values(INFORMATION_DIALOG_SHOWN, 7)).toEqual([0]);
    expect(units.values(TUTORIAL_MENU_FLAGS, 8)).toEqual([0]);
    expect(units.values(TUTORIAL_MENU_FLAGS, 9)).toEqual([1]);
  });

  it("is offered until every found hint is marked", () => {
    const session = save();
    expect(canClearHints(session.save)).toBe(true);
    apply(session, (draft) => clearHints(draft));
    expect(canClearHints(session.save)).toBe(false);
  });

  it("is offered exactly when clearing hints would change the save", () => {
    const session = save();
    const changes = () => {
      const pending = draft(session.save.slotData.units);
      clearHints(pending);
      return session.commit(pending);
    };
    const before = canClearHints(session.save);
    expect(before).toBe(true);
    expect(changes()).toBe(before);
    expect(canClearHints(session.save)).toBe(false);
    expect(changes()).toBe(false);
  });

  it("is not offered on a save with no hint rows", () => {
    const session = SaveSession.open(fixtureFile({ 0: [[SAVE_HASHSEED, 23]] }));
    expect(canClearHints(session.save)).toBe(false);
  });
});
