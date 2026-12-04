import type { Draft } from "@gbfr/core/draft";
import {
  INFORMATION_DIALOG_KEY,
  INFORMATION_DIALOG_SHOWN,
  TUTORIAL_MENU_FLAGS,
  TUTORIAL_MENU_KEY,
  TUTORIAL_WINDOW_FLAGS,
  TUTORIAL_WINDOW_KEY,
} from "./attributes";
import {
  DARK_PINCER_TUTORIAL,
  HINT_DIALOGS,
  HINT_MENUS,
  HINT_WINDOWS,
  MASTER_LEVEL_TUTORIAL,
} from "./data";

/** Marks the tutorial windows, menus and dialogs as shown. */
export function showHints(draft: Draft) {
  draft.setWhere(TUTORIAL_WINDOW_KEY, HINT_WINDOWS, TUTORIAL_WINDOW_FLAGS, {
    shown: true,
  });
  draft.setWhere(TUTORIAL_MENU_KEY, HINT_MENUS, TUTORIAL_MENU_FLAGS, {
    shown: true,
  });
  draft.setWhere(
    INFORMATION_DIALOG_KEY,
    HINT_DIALOGS,
    INFORMATION_DIALOG_SHOWN,
    { shown: true },
  );
}

export function showMasterLevelTutorial(draft: Draft) {
  const { windows, menus } = MASTER_LEVEL_TUTORIAL;
  draft.setWhere(TUTORIAL_WINDOW_KEY, windows, TUTORIAL_WINDOW_FLAGS, {
    shown: true,
  });
  draft.setWhere(TUTORIAL_MENU_KEY, menus, TUTORIAL_MENU_FLAGS, {
    shown: true,
  });
}

export const showDarkPincerTutorial = (draft: Draft) =>
  draft.setWhere(
    TUTORIAL_WINDOW_KEY,
    DARK_PINCER_TUTORIAL.windows,
    TUTORIAL_WINDOW_FLAGS,
    { shown: true },
  );
