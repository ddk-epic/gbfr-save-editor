import { describe, expect, it } from "vitest";
import {
  Attribute,
  checksumIndex,
  slotChecksum,
  readContainer,
  readSave,
  SAVE_HASHSEED,
} from "@gbfr/core";
import { SaveSession } from "@gbfr/core/session";
import { type EntityUnits, fixtureFile } from "gbfr-save-editor/testing";
import { apply } from "../helpers";

const LEVEL = Attribute.int(2704);
const LIST = Attribute.uintList(2818);
const SEED = 23;
/** Fills the end of the FlatBuffer. */
const TAIL = Attribute.boolList(9999);

const file = () =>
  fixtureFile({
    0: [[SAVE_HASHSEED, SEED]],
    30000: [
      [LEVEL, 11],
      [LIST, [1, 2, 3]],
    ],
    1: [[TAIL, Array(256).fill(false)]],
  });

const SHORTS = Attribute.ushortList(2819);
const LONGS = Attribute.longList(2820);
const EMPTY = Attribute.intList(2590);

const listUnits = (
  list: number[],
  empty: number[],
  shorts: number[],
  longs: bigint[],
) => ({
  0: [[SAVE_HASHSEED, SEED]] as EntityUnits,
  30000: [
    [LEVEL, 11],
    [LIST, list],
    [SHORTS, shorts],
    [LONGS, longs],
  ] as EntityUnits,
  5: [[EMPTY, empty]] as EntityUnits,
});

const listFile = () => fixtureFile(listUnits([1, 2, 3], [], [7], [8n]));

describe("SaveSession.commit lists", () => {
  it("grows a list and keeps every other unit", () => {
    const session = SaveSession.open(listFile());
    apply(session, (draft) => {
      draft.of(30000).set(LIST, [4, 5, 6, 7, 8]);
      draft.of(5).set(EMPTY, [0, 1, 20]);
      draft.of(30000).set(SHORTS, [1, 2, 3]);
      draft.of(30000).set(LONGS, [9n, 10n]);
    });

    expect(session.save.slotData.units.of(30000).get(LIST)).toEqual([
      4, 5, 6, 7, 8,
    ]);
    const units = readSave(session.export()).slotData.units;
    expect(units.of(30000).get(LIST)).toEqual([4, 5, 6, 7, 8]);
    expect(units.of(5).get(EMPTY)).toEqual([0, 1, 20]);
    expect(units.of(30000).get(SHORTS)).toEqual([1, 2, 3]);
    expect(units.of(30000).get(LONGS)).toEqual([9n, 10n]);
    expect(units.of(30000).get(LEVEL)).toBe(11);
  });

  it("writes the SlotData a save built with the edited values holds", () => {
    const session = SaveSession.open(listFile());
    apply(session, (draft) => {
      draft.of(30000).set(LIST, [4, 5, 6, 7, 8]);
      draft.of(5).set(EMPTY, [0, 1, 20]);
    });
    apply(session, (draft) => draft.of(30000).set(SHORTS, []));

    const exported = session.export();
    const built = fixtureFile(listUnits([4, 5, 6, 7, 8], [0, 1, 20], [], [8n]));
    const { slotDataOffset, slotDataSize } = readContainer(built).header;
    const end = slotDataOffset + slotDataSize;
    expect(exported.subarray(0, end)).toEqual(built.subarray(0, end));
    expect(exported.subarray(end).every((b) => b === 0)).toBe(true);
  });

  it("exports an unedited save unchanged", () => {
    const bytes = listFile();
    expect(SaveSession.open(bytes).export()).toEqual(bytes);
  });

  it("moves the checksums to the end of the grown SlotData and recomputes them", () => {
    const bytes = listFile();
    const session = SaveSession.open(bytes);
    apply(session, (draft) => draft.of(30000).set(LIST, [4, 5, 6, 7, 8]));
    const exported = session.export();

    const before = readContainer(bytes);
    const after = readContainer(exported);
    const index = checksumIndex(SEED);
    expect(exported.length).toBe(bytes.length);
    expect(after.slotData.length).toBeGreaterThan(before.slotData.length);
    expect(after.header.slotDataSize - before.header.slotDataSize).toBe(
      after.slotData.length - before.slotData.length,
    );
    expect(session.save.header.slotDataSize).toBe(after.header.slotDataSize);
    expect(after.checksums[index]).toBe(slotChecksum(after.slotData, index));
    after.checksums.forEach((sum, i) => {
      if (i !== index) expect(sum).toBe(before.checksums[i]);
    });
  });

  it("zeroes what a shorter SlotData leaves behind", () => {
    const session = SaveSession.open(listFile());
    apply(session, (draft) => draft.of(30000).set(LIST, []));
    const exported = session.export();

    const { slotDataOffset, slotDataSize } = readContainer(exported).header;
    expect(
      exported.subarray(slotDataOffset + slotDataSize).every((b) => b === 0),
    ).toBe(true);
  });
});

describe("SaveSession", () => {
  it("reads the edited values and leaves the opened bytes alone", () => {
    const bytes = file();
    const original = bytes.slice();
    const session = SaveSession.open(bytes);
    apply(session, (draft) => draft.of(30000).set(LEVEL, 15));
    expect(session.save.slotData.units.of(30000).get(LEVEL)).toBe(15);
    expect(bytes).toEqual(original);
  });

  it("exports the edits with the selected checksum recomputed", () => {
    const bytes = file();
    const session = SaveSession.open(bytes);
    apply(session, (draft) => draft.of(30000).set(LIST, [4, 5, 6]));
    const exported = session.export();

    expect(exported.length).toBe(bytes.length);
    const units = readSave(exported).slotData.units;
    expect(units.of(30000).get(LIST)).toEqual([4, 5, 6]);
    expect(units.of(30000).get(LEVEL)).toBe(11);

    const before = readContainer(bytes);
    const after = readContainer(exported);
    const index = checksumIndex(SEED);
    expect(after.checksums[index]).toBe(slotChecksum(after.slotData, index));
    expect(after.checksums[index]).not.toBe(before.checksums[index]);
    after.checksums.forEach((sum, i) => {
      if (i !== index) expect(sum).toBe(before.checksums[i]);
    });
  });
});
