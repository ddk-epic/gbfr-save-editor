import { hashId } from "@gbfr/core";
import {
  INFORMATION_DIALOG_KEYS,
  TUTORIAL_MENU_KEYS,
  TUTORIAL_WINDOW_KEYS,
  WINDOW_TIPS,
} from "./data.gen";

/** Tutorial inside story quest 0010B002. */
const SUMMON_EQUIP_WINDOW = "TU_SMN_EQUIP";
const SUMMON_EQUIP_MENU = "TUTORIAL_SMN_EQUIP";

/** Modals not seen shown in play. */
const UNSEEN_WINDOWS = [
  "C2770571",
  "F5FCF32C",
  "TU_LEVELINGHINT",
  "TU_PCROOMSETTING",
  "TU_TRIALABI",
  "4AC8FE6B",
  "TU_TRIALGUARD",
  "TU_ACT_PL0800",
  "TU_ACT_PL0900",
  "TU_ACT_PL1500",
  "TU_ACT_PL1700",
  "TU_OUGIGAGE",
  "TU_DUSHJUMP",
  "TU_TRIALLOCKON",
  "9FA858C6",
  "0BA128C6",
  "TU_TRIALATTACK",
  "TU_TRIALDODGE",
  "TU_STANGAGE",
  "TU_TRIALCHAINBURST",
  "25197EF9",
  "D2DFB343",
  "01E37CB3",
  "FEC4CF4E",
  "F04B1B58",
  "TU_CP_BLOCK",
  "0432DD74",
  "5043C8A5",
  "51402A1F",
  "D4E7C63D",
  "8EFFD3B9",
  "TU_CP_INVITE_BOX",
  "743A6291",
  "FDF6D4F9",
  "6539D68D",
  "66C37C39",
  "6B9822A6",
  "D3B2178B",
  "D6FEF7F2",
  "4284BD81",
  "452067AB",
  "2BCC3BFE",
];

/** Menu tutorials not seen finished in play. */
const UNSEEN_MENUS = [
  "TUTORIAL_ABILITY",
  "TUTORIAL_MENU_EQUIP",
  "TUTORIAL_SIDE_QUEST",
  "TUTORIAL_INPUT_CURSOR",
  "TUTORIAL_SPOILER_INIT_SETTING",
  "TUTORIAL_CP_INVITE_BOX",
  "TUTORIAL_CP_BLOCK",
];

/** Dialogs not seen shown in play. */
const UNSEEN_DIALOGS = [
  "DDF63B63",
  "37778842",
  "A58C7812",
  "24778226",
  "48D87040",
  "7A6486E1",
  "C03ED824",
];

const hashesExcept = (
  keys: Readonly<Record<number, string>>,
  except: readonly string[],
) =>
  Object.entries(keys).flatMap(([hash, key]) =>
    except.includes(key) ? [] : [Number(hash)],
  );

const SKIPPED_WINDOWS = [...UNSEEN_WINDOWS, SUMMON_EQUIP_WINDOW];

/** `tutorial_window.Key` of the modals `clearHints` marks. */
export const HINT_WINDOWS = hashesExcept(TUTORIAL_WINDOW_KEYS, SKIPPED_WINDOWS);

/** `tutorial_menu.Key` of the tutorials `clearHints` marks. */
export const HINT_MENUS = hashesExcept(TUTORIAL_MENU_KEYS, [
  ...UNSEEN_MENUS,
  SUMMON_EQUIP_MENU,
]);

/** `infomation_dialog.Key` of the dialogs `clearHints` marks. */
export const HINT_DIALOGS = hashesExcept(
  INFORMATION_DIALOG_KEYS,
  UNSEEN_DIALOGS,
);

/** Tips that unlock beside a hint. */
const TIPS_BESIDE_HINTS = [
  0x6a612362,
  0x7af994d1,
  0xad03fd1f,
  0x7b15c746,
  0x06d4f9a2,
  0x98ddc36e,
  0xcb7db2d1,
  0xbfe7448e,
  0x1c841dc4,
  0x6f1a2d86,
  0x79cba3fb,
  0x38b3d8a9,
  0xf30ead3c,
  hashId("NOTE_WINDOW_TIPS_99"),
  hashId("NOTE_WINDOW_TIPS_100"),
  hashId("NOTE_WINDOW_TIPS_101"),
  0xc53c206f,
  0x9beabcbc,
  0x9a50430c,
  hashId("NOTE_WINDOW_TIPS_49"),
  0xbc721835,
  0x0a2b64b3,
  0xd880f0b7,
  0xde5da575,
  0xd3d37684,
  0x98471314,
  0x9bff336c,
  0xc6d546d5,
  0xf85ca133,
  0x94e09a15,
  0x1400d7a6,
];

/** `story_note_tips.Key` of the tips `clearHints` unlocks. */
export const HINT_TIPS = [
  ...WINDOW_TIPS.flatMap(([tip, window]) =>
    SKIPPED_WINDOWS.includes(window) ? [] : [tip],
  ),
  ...TIPS_BESIDE_HINTS,
];

/** Tips by `story_note_tips.Key`. */
export const MASTER_LEVEL_TUTORIAL = {
  windows: ["TU_SKL_BD", "TU_SKL_BD_GET_LV"].map(hashId),
  menus: [hashId("TUTORIAL_MENU_SKL_BD")],
  tips: [0x19f49618, 0x7835496e],
};

/** Shown after the first dark wee pincer. */
export const DARK_PINCER_TUTORIAL = {
  windows: [0x77a64542],
  tips: [0xfe22112b],
};
