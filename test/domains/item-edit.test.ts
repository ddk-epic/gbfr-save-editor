import { describe, expect, it } from "vitest";
import { apply } from "../helpers";
import { hashId, SAVE_ENTITY } from "@gbfr/core";
import { maxTreasures, setTreasureCount } from "@gbfr/item/edit";
import {
  canMaxTreasures,
  INVENTORY_TABS,
  ITEM_ACQUIRED,
  ITEM_ACQUIRED_LAST,
  ITEM_COUNT,
  ITEM_FLAGS,
  ITEM_KEY,
} from "@gbfr/item";
import { SaveSession } from "@gbfr/core/session";
import { fixtureFile } from "gbfr-save-editor/testing";

const ROWS: readonly [
  key: number,
  count: number,
  flags: number,
  got: number,
][] = [
  [hashId("ITEM_10_0000"), 0, 0, 0],
  [hashId("ITEM_10_0001"), 5, 13, 3],
  [hashId("ITEM_10_0002"), 999, 12, 4],
  [hashId("ITEM_21_0000"), 63429, 12, 5],
  [0x58fc9b99, 0, 0, 0],
  [hashId("ITEM_23_0000"), 0, 12, 6],
  [hashId("ITEM_23_0001"), 0, 4, 0],
  [hashId("ITEM_23_0006"), 3, 12, 7],
  [hashId("ITEM_19_0001"), 308, 12, 8],
  [hashId("ITEM_19_0002"), 0, 0, 0],
  [hashId("ITEM_70_0004"), 0, 0, 0],
];

const open = (rows = ROWS) =>
  SaveSession.open(
    fixtureFile({
      [SAVE_ENTITY]: [
        [ITEM_ACQUIRED_LAST, 8],
        [INVENTORY_TABS, 4],
      ],
      ...Object.fromEntries(
        rows.map(([key, count, flags, got], index) => [
          index + 1,
          [
            [ITEM_KEY, key],
            [ITEM_COUNT, count],
            [ITEM_FLAGS, flags],
            [ITEM_ACQUIRED, got],
          ],
        ]),
      ),
    }),
  );

describe("maxTreasures", () => {
  it("raises each treasure to its count", () => {
    const session = open();
    apply(session, (draft) => maxTreasures(draft));
    const units = session.save.slotData.units;
    const count = (row: number) => units.of(row + 1).get(ITEM_COUNT);

    expect(ROWS.map((_, row) => count(row))).toEqual([
      999, 999, 999, 99999, 999, 99, 1, 3, 308, 0, 0,
    ]);
  });

  it("marks raised rows and numbers the newly gained", () => {
    const session = open();
    apply(session, (draft) => maxTreasures(draft));
    const units = session.save.slotData.units;
    const flags = (row: number) => units.values(ITEM_FLAGS, row + 1);
    const got = (row: number) => units.values(ITEM_ACQUIRED, row + 1);

    expect(flags(0)).toEqual([12]);
    expect(flags(1)).toEqual([13]);
    expect(flags(9)).toEqual([0]);
    expect(flags(10)).toEqual([0]);
    expect(got(0)).toEqual([9]);
    expect(got(1)).toEqual([3]);
    expect(got(4)).toEqual([10]);
    expect(got(6)).toEqual([11]);
    const at = units.of(SAVE_ENTITY);
    expect(at.get(ITEM_ACQUIRED_LAST)).toBe(11);
    expect(units.values(INVENTORY_TABS, SAVE_ENTITY)).toEqual([5]);
  });

  it("is offered until nothing is left to raise", () => {
    const session = open();
    expect(canMaxTreasures(session.save)).toBe(true);
    apply(session, (draft) => maxTreasures(draft));
    expect(canMaxTreasures(session.save)).toBe(false);
    expect(() => apply(session, (draft) => maxTreasures(draft))).toThrow(
      "already",
    );
  });
});

describe("setTreasureCount", () => {
  const set = (key: string, count: number) => {
    const session = open();
    apply(session, (draft) => setTreasureCount(draft, key, count));
    return session.save.slotData.units;
  };
  const row = (units: ReturnType<typeof set>, index: number) =>
    [ITEM_COUNT, ITEM_FLAGS, ITEM_ACQUIRED].map(
      (attribute) => units.values(attribute, index + 1)?.[0],
    );

  it("marks and numbers a treasure never held", () => {
    const units = set("ITEM_10_0000", 40);
    expect(row(units, 0)).toEqual([40, 12, 9]);
    expect(row(units, 1)).toEqual([5, 13, 3]);
    expect(units.of(SAVE_ENTITY).get(ITEM_ACQUIRED_LAST)).toBe(9);
    expect(units.values(INVENTORY_TABS, SAVE_ENTITY)).toEqual([5]);
  });

  it("keeps the number of a raised treasure", () => {
    const units = set("ITEM_10_0001", 6);
    expect(row(units, 1)).toEqual([6, 13, 3]);
    expect(units.of(SAVE_ENTITY).get(ITEM_ACQUIRED_LAST)).toBe(8);
  });

  it("lowers the count alone", () => {
    const units = set("ITEM_10_0001", 0);
    expect(row(units, 1)).toEqual([0, 13, 3]);
    expect(units.values(INVENTORY_TABS, SAVE_ENTITY)).toEqual([4]);
  });

  it("takes counts up to the game's cap", () => {
    expect(row(set("ITEM_21_0000", 99999), 3)[0]).toBe(99999);
    expect(row(set("ITEM_23_0001", 999), 6)[0]).toBe(999);
    expect(() => set("ITEM_10_0000", 1000)).toThrow("0 to 999");
    expect(() => set("ITEM_10_0000", -1)).toThrow("0 to 999");
    expect(() => set("ITEM_10_0000", 1.5)).toThrow("0 to 999");
  });

  it("rejects curios and key items", () => {
    expect(() => set("ITEM_19_0001", 1)).toThrow("no count");
    expect(() => set("ITEM_70_0004", 1)).toThrow("no count");
  });
});
