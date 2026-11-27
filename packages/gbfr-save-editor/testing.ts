// Builds saves in memory for tests, without a SaveData*.dat.

import {
  type Attribute,
  checksumIndex,
  slotChecksum,
  CHECKSUM_COUNT,
  encodeSaveDataBinary,
  FOOTER_SIZE,
  HEADER_SIZE,
  SLOT_DATA_SIZE_AT,
  type SaveHeader,
  type Save,
  type SaveUnit,
  UnitStore,
  hashId,
  SAVE_ENTITY,
  SAVE_HASHSEED,
} from "@gbfr/core";
import {
  CHARACTER_FIRST,
  CHARACTER_KEY,
  CHARACTER_LEVEL,
} from "@gbfr/character";
import { ITEM_COUNT, ITEM_KEY } from "@gbfr/item";
import { SIGIL_FIRST, SIGIL_ID, SIGIL_KEY } from "@gbfr/sigil";

/** An entity's units as attribute and values; a non-array value is a single value. */
export type EntityUnits = [Attribute<unknown>, unknown][];

export function saveUnits(
  entities: Record<number, EntityUnits> = {},
): SaveUnit[] {
  const units: SaveUnit[] = [];
  for (const [entity, pairs] of Object.entries(entities))
    for (const [attribute, values] of pairs)
      units.push({
        attribute: attribute.id,
        entity: Number(entity),
        valueType: attribute.valueType,
        values: Array.isArray(values) ? values : [values],
      } as SaveUnit);
  return units;
}

export const unitStore = (entities: Record<number, EntityUnits> = {}) =>
  new UnitStore(saveUnits(entities));

/** A save holding one character, one item and one sigil. */
export const sampleUnits = () =>
  unitStore({
    [CHARACTER_FIRST]: [
      [CHARACTER_KEY, hashId("PL0000")],
      [CHARACTER_LEVEL, 100],
    ],
    1: [
      [ITEM_KEY, hashId("ITEM_10_0000")],
      [ITEM_COUNT, 3],
    ],
    [SIGIL_FIRST]: [
      [SIGIL_ID, 71],
      [SIGIL_KEY, hashId("GEEN_158_13")],
    ],
  });

/** Game layout. */
const SLOT_DATA_OFFSET = 0x1434;
/** Bytes. */
const FIXTURE_ROOM = 0x10000;

/** A save with a valid header and checksums around the given SlotData units. */
export function fixtureSave({
  slotData = unitStore(),
  header = {},
  ...rest
}: Partial<Omit<Save, "header" | "slotData">> & {
  slotData?: UnitStore;
  header?: Partial<SaveHeader>;
} = {}): Save {
  return {
    header: {
      mainVersion: 2,
      steamId: 0n,
      subVersion: 2,
      systemDataOffset: 0x34,
      slotDataOffset: 0x1434,
      systemDataSize: 0x410,
      slotDataSize: 0x1000,
      ...header,
    },
    checksums: Array.from({ length: 10 }, () => 1n),
    systemData: { version: undefined, units: unitStore() },
    slotData: { version: 1, units: slotData },
    ...rest,
  };
}

/** A save file in the game's layout, cut 64 KiB past SlotData; computes only the checksum SAVE_HASHSEED picks. */
export function fixtureFile(
  entities: Record<number, EntityUnits>,
  systemEntities: Record<number, EntityUnits> = {},
): Uint8Array {
  const units = saveUnits(entities);
  const systemData = encodeSaveDataBinary({
    version: undefined,
    units: saveUnits(systemEntities),
  });
  const slotData = encodeSaveDataBinary({ version: 1, units });
  const seed = units.find(
    (unit) =>
      unit.attribute === SAVE_HASHSEED.id && unit.entity === SAVE_ENTITY,
  )?.values[0] as number | undefined;
  const checksums = Array.from({ length: CHECKSUM_COUNT }, () => 1n);
  if (seed !== undefined)
    checksums[checksumIndex(seed)] = slotChecksum(
      slotData,
      checksumIndex(seed),
    );

  const slotDataSize = slotData.length + CHECKSUM_COUNT * 8 + FOOTER_SIZE;
  const file = new Uint8Array(SLOT_DATA_OFFSET + slotDataSize + FIXTURE_ROOM);
  const view = new DataView(file.buffer);
  view.setUint32(0x00, 2, true);
  view.setUint32(0x10, 2, true);
  view.setBigUint64(0x14, BigInt(HEADER_SIZE), true);
  view.setBigUint64(0x1c, BigInt(SLOT_DATA_OFFSET), true);
  view.setBigUint64(0x24, BigInt(systemData.length), true);
  view.setBigUint64(SLOT_DATA_SIZE_AT, BigInt(slotDataSize), true);
  file.set(systemData, HEADER_SIZE);
  file.set(slotData, SLOT_DATA_OFFSET);
  const footer = SLOT_DATA_OFFSET + slotData.length;
  checksums.forEach((sum, i) => view.setBigUint64(footer + i * 8, sum, true));
  const tail = footer + CHECKSUM_COUNT * 8;
  view.setBigUint64(tail, BigInt(slotData.length), true);
  view.setBigUint64(tail + 8, BigInt(CHECKSUM_COUNT * 8), true);
  view.setUint32(tail + 16, 1, true);
  return file;
}
