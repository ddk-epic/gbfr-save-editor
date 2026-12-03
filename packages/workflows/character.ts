import type { UnitEntity } from "@gbfr/core";
import type { Draft } from "@gbfr/core/draft";
import { CHARACTER_KEY, lockedCharacters } from "@gbfr/character";
import { joinCharacter, raiseMasterLevel } from "@gbfr/character/edit";
import { unlockTips } from "@gbfr/journal/edit";
import { characterLevelTrophies, masterLevelTrophies } from "@gbfr/trophy/edit";
import { MASTER_LEVEL_TUTORIAL } from "@gbfr/tutorial";
import { showMasterLevelTutorial } from "@gbfr/tutorial/edit";

/** Joins a Crewmate menu character at level 100 and writes its level trophies. */
export function unlockCharacter(draft: Draft, character: UnitEntity) {
  joinCharacter(draft, character);
  const key = draft.of(character).get(CHARACTER_KEY)!;
  characterLevelTrophies(draft, key);
}

export function unlockAllCharacters(draft: Draft) {
  for (const entity of lockedCharacters(draft)) unlockCharacter(draft, entity);
}

/** Sets the last master level, earns its badges and finishes its tutorial. */
export function maxMasterLevel(draft: Draft, character: UnitEntity) {
  raiseMasterLevel(draft, character);
  const key = draft.of(character).get(CHARACTER_KEY)!;
  masterLevelTrophies(draft, key);
  showMasterLevelTutorial(draft);
  unlockTips(draft, MASTER_LEVEL_TUTORIAL.tips);
}
