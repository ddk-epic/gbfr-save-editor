import { describe, expect, it } from "vitest";
import { parseSteamId, readSave, SAVE_HASHSEED } from "@gbfr/core";
import { SaveSession } from "@gbfr/core/session";
import { editSteamId } from "@gbfr/profile/edit";
import { PLAYER_STEAM_ID, PROFILE_FIRST } from "@gbfr/profile";
import { fixtureFile } from "gbfr-save-editor/testing";
import { apply } from "../helpers";

const OLD = 76561198044199208n;
const NEW = 76561198148729909n;
const OTHER = 76561197960265729n;

describe("parseSteamId", () => {
  it("reads a SteamID64 of an individual account", () => {
    expect(parseSteamId("76561198148729909")).toBe(NEW);
    expect(parseSteamId(" 76561198148729909 ")).toBe(NEW);
  });

  it("rejects anything else", () => {
    for (const text of [
      "",
      "7656119814872990",
      "765611981487299090",
      "7656119814872990a",
      "-76561198148729909",
      "76561197960265728",
      "76561202255233024",
      "[U:1:188464181]",
    ])
      expect(parseSteamId(text), text).toBeUndefined();
  });
});

const session = (ownCard: bigint) =>
  SaveSession.open(
    fixtureFile({
      0: [[SAVE_HASHSEED, 23]],
      [PROFILE_FIRST]: [[PLAYER_STEAM_ID, ownCard]],
      10700: [[PLAYER_STEAM_ID, OTHER]],
    }),
  );

describe("Steam ID change", () => {
  it("writes the header and the own card, leaving other cards", () => {
    const s = session(OLD);
    apply(s, (draft) => editSteamId(draft, NEW));
    s.setSteamId(NEW);

    const saved = readSave(s.export());
    expect(saved.header.steamId).toBe(NEW);
    const units = saved.slotData.units;
    expect(units.of(PROFILE_FIRST).get(PLAYER_STEAM_ID)).toBe(NEW);
    expect(units.of(10700).get(PLAYER_STEAM_ID)).toBe(OTHER);
  });

  it("leaves an unfilled own card at 0", () => {
    const s = session(0n);
    apply(s, (draft) => editSteamId(draft, NEW));
    s.setSteamId(NEW);

    const saved = readSave(s.export());
    expect(saved.header.steamId).toBe(NEW);
    expect(saved.slotData.units.of(PROFILE_FIRST).get(PLAYER_STEAM_ID)).toBe(
      0n,
    );
  });
});
