import { checksumIndex, slotChecksum } from "./checksum";
import {
  CHECKSUM_COUNT,
  FOOTER_SIZE,
  SLOT_DATA_CAPACITY,
  SLOT_DATA_SIZE_AT,
  STEAM_ID_AT,
} from "./container";
import type { Draft } from "./draft";
import { readSave, type Save } from "./read-save";
import { encodeSaveDataBinary } from "./save-data-binary";
import { SAVE_ENTITY, SAVE_HASHSEED } from "./save-entity";

/** A save file open for editing. */
export class SaveSession {
  private constructor(
    private readonly bytes: Uint8Array,
    readonly save: Save,
  ) {}

  /** Opens a copy of `bytes`. */
  static open(bytes: Uint8Array): SaveSession {
    const copy = new Uint8Array(bytes);
    return new SaveSession(copy, readSave(copy));
  }

  /** Applies the draft's pending values, all or none; returns whether anything changed. */
  commit(draft: Draft): boolean {
    const units = this.save.slotData.units;
    if (draft.units !== units)
      throw new Error("draft was made over other units");
    const changes = draft.pending().flatMap(({ attribute, entity, values }) => {
      const unit = units.get(attribute, entity);
      if (unit === undefined)
        throw new Error(`no unit ${attribute.id} at ${entity} to write`);
      const same =
        unit.values.length === values.length &&
        values.every((value, i) => value === unit.values[i]);
      return same ? [] : [{ unit, values }];
    });
    for (const { unit, values } of changes)
      (unit as { values: unknown[] }).values = [...values];
    return changes.length > 0;
  }

  /** Sets the header's Steam ID. */
  setSteamId(id: bigint) {
    this.save.header.steamId = id;
  }

  /** The save file with SlotData encoded again and the selected checksum recomputed. */
  export(): Uint8Array<ArrayBuffer> {
    const { header, slotData, checksums } = this.save;
    const flatBuffer = encodeSaveDataBinary({
      version: slotData.version,
      units: slotData.units.all(),
    });
    const size = flatBuffer.length + CHECKSUM_COUNT * 8 + FOOTER_SIZE;
    const base = header.slotDataOffset;
    const capacity = Math.min(SLOT_DATA_CAPACITY, this.bytes.length - base);
    if (size > capacity)
      throw new Error(`SlotData of ${size} bytes exceeds its ${capacity}`);

    const index = checksumIndex(
      slotData.units.of(SAVE_ENTITY).get(SAVE_HASHSEED),
    );
    checksums[index] = slotChecksum(flatBuffer, index);
    header.slotDataSize = size;

    const file = new Uint8Array(this.bytes);
    const view = new DataView(file.buffer);
    file.fill(0, base, base + capacity);
    file.set(flatBuffer, base);
    const footer = base + flatBuffer.length;
    checksums.forEach((sum, i) => view.setBigUint64(footer + i * 8, sum, true));
    const tail = footer + CHECKSUM_COUNT * 8;
    view.setBigUint64(tail, BigInt(flatBuffer.length), true);
    view.setBigUint64(tail + 8, BigInt(CHECKSUM_COUNT * 8), true);
    view.setUint32(tail + 16, 1, true);
    view.setBigUint64(SLOT_DATA_SIZE_AT, BigInt(size), true);
    view.setBigUint64(STEAM_ID_AT, header.steamId, true);
    return file;
  }
}
