// Usage: pnpm check:save [files...], every tmp/SaveData*.dat by default.
// Reads, validates and re-encodes save files, printing the issues per file.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  SaveFormatError,
  readSave,
  validateSave,
} from "../packages/gbfr-save-editor/index";
import { readContainer } from "../packages/core/container";
import {
  decodeSaveDataBinary,
  encodeSaveDataBinary,
} from "../packages/core/save-data-binary";

/** First byte where re-encoding a FlatBuffer departs from it, or -1. */
function reencodeDiff(flatBuffer: Uint8Array): number {
  const encoded = encodeSaveDataBinary(decodeSaveDataBinary(flatBuffer));
  const length = Math.max(encoded.length, flatBuffer.length);
  for (let i = 0; i < length; i++) if (encoded[i] !== flatBuffer[i]) return i;
  return -1;
}

const files = process.argv.slice(2);
if (files.length === 0)
  for (const name of readdirSync("tmp").sort())
    if (/^SaveData.*\.dat$/.test(name)) files.push(join("tmp", name));
if (files.length === 0) {
  console.error("no save files given and none in tmp/");
  process.exit(1);
}

const summarize = ({ code, ...params }: { code: string }) =>
  [code, ...Object.entries(params).map(([k, v]) => `${k}=${v}`)].join(" ");

let rejected = false;
for (const file of files) {
  let issues: { severity: string; code: string }[];
  try {
    const bytes = readFileSync(file);
    issues = validateSave(readSave(bytes));
    const { systemData, slotData } = readContainer(bytes);
    for (const [what, flatBuffer] of [
      ["SystemData", systemData],
      ["SlotData", slotData],
    ] as const) {
      const at = reencodeDiff(flatBuffer);
      if (at >= 0)
        issues.push({
          severity: "reject",
          code: "reencodeDiffers",
          what,
          at: `0x${at.toString(16)}`,
        } as { severity: string; code: string });
    }
  } catch (error) {
    if (!(error instanceof SaveFormatError)) throw error;
    issues = [{ severity: "reject", ...error.issue }];
  }
  rejected ||= issues.some((issue) => issue.severity === "reject");
  console.log(`${file}: ${issues.length ? `${issues.length} issues` : "ok"}`);
  for (const { severity, ...issue } of issues)
    console.log(`  ${severity.padEnd(7)} ${summarize(issue)}`);
}
process.exit(rejected ? 1 : 0);
