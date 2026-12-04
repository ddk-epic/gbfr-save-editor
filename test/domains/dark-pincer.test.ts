import { describe, expect, it } from "vitest";
import { apply } from "../helpers";
import { SAVE_ENTITY } from "@gbfr/core";
import { SaveSession } from "@gbfr/core/session";
import {
  canCollectDarkPincers,
  DARK_PINCER_FLAGS,
  DARK_PINCER_ID,
  ITEM_ACQUIRED,
  ITEM_ACQUIRED_LAST,
  ITEM_COUNT,
  ITEM_FLAGS,
  ITEM_KEY,
} from "@gbfr/item";
import { TIP_FLAGS, TIP_KEY } from "@gbfr/journal";
import { TROPHY_EARNED, TROPHY_PROGRESS } from "@gbfr/trophy";
import { TUTORIAL_WINDOW_FLAGS, TUTORIAL_WINDOW_KEY } from "@gbfr/tutorial";
import { collectDarkPincers } from "@gbfr/workflows";
import { fixtureFile } from "gbfr-save-editor/testing";

const PINCERS = 20;
const UNUSED = PINCERS + 1;
const ITEM = 40;

/** A save with the first `collected` pincers collected. */
const open = (collected: number) =>
  SaveSession.open(
    fixtureFile({
      [SAVE_ENTITY]: [
        [ITEM_ACQUIRED_LAST, 100],
        [TROPHY_EARNED, Array<boolean>(1700).fill(false)],
        [TROPHY_PROGRESS, Array<bigint>(1200).fill(0n)],
      ],
      ...Object.fromEntries(
        Array.from({ length: UNUSED }, (_, i) => [
          i + 1,
          [
            [DARK_PINCER_ID, i < PINCERS ? 0x50100001 + i : 0],
            [DARK_PINCER_FLAGS, i < collected ? 1 : 0],
          ],
        ]),
      ),
      [ITEM]: [
        [ITEM_KEY, 0x9fba96d1],
        [ITEM_COUNT, collected],
        [ITEM_FLAGS, collected ? 36 : 0],
        [ITEM_ACQUIRED, collected ? 100 : 0],
        [TUTORIAL_WINDOW_KEY, 0x77a64542],
        [TUTORIAL_WINDOW_FLAGS, 0],
        [TIP_KEY, 0xfe22112b],
        [TIP_FLAGS, 2],
      ],
    }),
  );

describe("collectDarkPincers", () => {
  it.each([0, 2])("collects the pincers left after %i", (collected) => {
    const session = open(collected);
    expect(canCollectDarkPincers(session.save)).toBe(true);
    apply(session, (draft) => collectDarkPincers(draft));
    const units = session.save.slotData.units;
    const last = 100 + PINCERS - collected;

    for (let entity = 1; entity <= PINCERS; entity++)
      expect(units.values(DARK_PINCER_FLAGS, entity)).toEqual([1]);
    expect(units.values(DARK_PINCER_FLAGS, UNUSED)).toEqual([0]);
    expect(units.values(ITEM_COUNT, ITEM)).toEqual([PINCERS]);
    expect(units.values(ITEM_FLAGS, ITEM)).toEqual([36]);
    expect(units.values(ITEM_ACQUIRED, ITEM)).toEqual([last]);
    expect(units.of(SAVE_ENTITY).get(ITEM_ACQUIRED_LAST)).toBe(last);
    expect(units.values(TUTORIAL_WINDOW_FLAGS, ITEM)).toEqual([1]);
    expect(units.values(TIP_FLAGS, ITEM)).toEqual([3]);

    const progress = units.of(SAVE_ENTITY).get(TROPHY_PROGRESS);
    expect([progress[992], progress[1055]]).toEqual([20n, 20n]);
    expect(
      units
        .of(SAVE_ENTITY)
        .get(TROPHY_EARNED)
        .flatMap((earned, key) => (earned ? [key] : [])),
    ).toEqual([1342, 1343, 1344, 1345, 1466, 1487, 1488]);
  });

  it("is not offered with every pincer collected", () => {
    const session = open(PINCERS);
    expect(canCollectDarkPincers(session.save)).toBe(false);
    expect(() => apply(session, (draft) => collectDarkPincers(draft))).toThrow(
      "already",
    );
  });
});
