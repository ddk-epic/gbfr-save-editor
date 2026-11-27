import type { Draft } from "@gbfr/core/draft";
import {
  PLAYER_STEAM_ID,
  PROFILE_FIRST,
  PROFILE_QUESTS_CLEARED,
} from "./attributes";

/** Adds `count` to the profile's quests cleared. */
export function countQuestsCleared(draft: Draft, count: number) {
  if (count === 0) return;
  const profile = draft.of(PROFILE_FIRST);
  profile.set(
    PROFILE_QUESTS_CLEARED,
    profile.get(PROFILE_QUESTS_CLEARED) + count,
  );
}

/** Sets the own card's Steam ID unless unfilled. */
export function editSteamId(draft: Draft, id: bigint) {
  const profile = draft.of(PROFILE_FIRST);
  if (profile.get(PLAYER_STEAM_ID) !== 0n) profile.set(PLAYER_STEAM_ID, id);
}
