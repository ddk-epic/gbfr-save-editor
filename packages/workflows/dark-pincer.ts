import type { Draft } from "@gbfr/core/draft";
import { collectedDarkPincerCount } from "@gbfr/item";
import { gainDarkPincers } from "@gbfr/item/edit";
import { unlockTips } from "@gbfr/journal/edit";
import { darkPincerTrophies } from "@gbfr/trophy/edit";
import { DARK_PINCER_TUTORIAL } from "@gbfr/tutorial";
import { showDarkPincerTutorial } from "@gbfr/tutorial/edit";

/** Collects every dark wee pincer, with its trophies and tutorial. */
export function collectDarkPincers(draft: Draft) {
  gainDarkPincers(draft);
  darkPincerTrophies(draft, collectedDarkPincerCount(draft));
  showDarkPincerTutorial(draft);
  unlockTips(draft, DARK_PINCER_TUTORIAL.tips);
}
