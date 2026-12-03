import { hashId } from "../../packages/core/xxhash32-custom";
import { UNNAMED_KEY, type Context } from "./context";

const hashOf = (key: string) =>
  UNNAMED_KEY.test(key) ? parseInt(key, 16) : hashId(key);
const hex = (hash: number) => `0x${hash.toString(16).padStart(8, "0")}`;

export function genTutorial({ db, emit }: Context) {
  const emitKeys = (name: string, table: string) => {
    const keys = (
      db
        .prepare(`select distinct Key as k from ${table} where Key <> ''`)
        .all() as { k: string }[]
    )
      .map(({ k }) => k)
      .sort();
    emit(
      "tutorial",
      `/** ${table}.Key, ${keys.length} keys. */
export const ${name}: Readonly<Record<number, string>> = {
${keys.map((key) => `  ${hex(hashOf(key))}: ${JSON.stringify(key)},`).join("\n")}
};`,
    );
    console.log(`${name}: ${keys.length} keys`);
    return new Set(keys);
  };
  const windows = emitKeys("TUTORIAL_WINDOW_KEYS", "tutorial_window");
  emitKeys("TUTORIAL_MENU_KEYS", "tutorial_menu");
  emitKeys("INFORMATION_DIALOG_KEYS", "infomation_dialog");

  const tips = (
    db
      .prepare(
        "select TutorialWindowIdUnlockRequirement as tip, TextBodyIdController as window from story_note_tips order by tip",
      )
      .all() as { tip: string; window: string }[]
  ).filter(({ window }) => windows.has(window));
  emit(
    "tutorial",
    `/** story_note_tips key hash and the tutorial_window.Key it repeats, ${tips.length} tips. */
export const WINDOW_TIPS: readonly (readonly [tip: number, window: string])[] = [
${tips.map(({ tip, window }) => `  [${hex(hashOf(tip))}, ${JSON.stringify(window)}],`).join("\n")}
];`,
  );
  console.log(`WINDOW_TIPS: ${tips.length} tips`);
}
