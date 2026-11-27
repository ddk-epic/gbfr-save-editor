import { describe, expect, it } from "vitest";
import {
  Attribute,
  decodeSaveDataBinary,
  encodeSaveDataBinary,
} from "@gbfr/core";
import { saveUnits } from "gbfr-save-editor/testing";

const units = saveUnits({
  7: [
    [Attribute.uint(30), 5],
    [Attribute.long(31), [-1n, 2n]],
  ],
  0: [
    [Attribute.uint(30), 0],
    [Attribute.boolList(32), [true, false, true]],
    [Attribute.intList(33), []],
  ],
  3: [[Attribute.float(34), 0.25]],
});

describe("encodeSaveDataBinary", () => {
  it("decodes back to the units, sorted by attribute, then entity", () => {
    const { version, units: decoded } = decodeSaveDataBinary(
      encodeSaveDataBinary({ version: 1, units }),
    );
    const byKey = [...units].sort(
      (a, b) =>
        a.valueType.localeCompare(b.valueType) ||
        a.attribute - b.attribute ||
        a.entity - b.entity,
    );
    expect(version).toBe(1);
    expect(
      [...decoded].sort((a, b) => a.valueType.localeCompare(b.valueType)),
    ).toEqual(byKey);
  });

  it("encodes decoded bytes to the same bytes", () => {
    const bytes = encodeSaveDataBinary({ version: undefined, units });
    expect(encodeSaveDataBinary(decodeSaveDataBinary(bytes))).toEqual(bytes);
  });

  it("does not depend on the order units come in", () => {
    const forward = encodeSaveDataBinary({ version: 1, units });
    const reversed = encodeSaveDataBinary({
      version: 1,
      units: [...units].reverse(),
    });
    expect(reversed).toEqual(forward);
  });

  it("aligns 8-byte values", () => {
    const bytes = encodeSaveDataBinary({ version: 1, units });
    const view = new DataView(bytes.buffer);
    const at = bytes.findIndex(
      (_, i) =>
        i % 8 === 0 &&
        i + 16 <= bytes.length &&
        view.getBigInt64(i, true) === -1n &&
        view.getBigInt64(i + 8, true) === 2n,
    );
    expect(at).toBeGreaterThan(-1);
  });
});
