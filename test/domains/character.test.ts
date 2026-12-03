import { describe, expect, it } from "vitest";
import { apply } from "../helpers";
import { hashId, SAVE_ENTITY } from "@gbfr/core";
import {
  CHARACTER_BASE_ATTACK,
  CHARACTER_BASE_HP,
  CHARACTER_FIRST,
  CHARACTER_FLAGS,
  CHARACTER_KEY,
  CHARACTER_LEVEL,
  CHARACTER_MASTER_BREAK_MARKS,
  CHARACTER_MASTER_XP,
  CHARACTER_XP,
  masteryRange,
  CAPTAIN,
  canUnlockAllCharacters,
  canUnlockCharacter,
  characterEntities,
  joinedCharacters,
  playableCharacters,
  readCaptain,
  readMasterLevel,
} from "@gbfr/character";
import { joinCharacterAt, maxCharacterLevel } from "@gbfr/character/edit";
import {
  maxMasterLevel,
  unlockAllCharacters,
  unlockCharacter,
} from "@gbfr/workflows";
import {
  TROPHY_CHARACTER_LEVEL,
  TROPHY_EARNED,
  TROPHY_PROGRESS,
} from "@gbfr/trophy";
import { TIP_FLAGS, TIP_KEY } from "@gbfr/journal";
import {
  TUTORIAL_MENU_FLAGS,
  TUTORIAL_MENU_KEY,
  TUTORIAL_WINDOW_FLAGS,
  TUTORIAL_WINDOW_KEY,
} from "@gbfr/tutorial";
import { SaveSession } from "@gbfr/core/session";
import { fixtureFile, unitStore } from "gbfr-save-editor/testing";

describe("characterEntities", () => {
  it("gives each character's id with its coordinates, skipping empty entities", () => {
    const units = unitStore({
      [CHARACTER_FIRST]: [[CHARACTER_KEY, hashId("PL0300")]],
      [CHARACTER_FIRST + 1]: [[CHARACTER_KEY, hashId("")]],
    });
    expect(characterEntities(units)).toEqual([
      {
        character: "PL0300",
        gear: CHARACTER_FIRST,
        mastery: masteryRange(CHARACTER_FIRST),
      },
    ]);
  });
});

describe("readMasterLevel", () => {
  it("gives the highest level the spent MSP pays for", () => {
    // Level 3 costs 6000 MSP in chara_master_exp.
    const level = (xp: number) =>
      readMasterLevel(
        unitStore({ [CHARACTER_FIRST]: [[CHARACTER_MASTER_XP, xp]] }),
        CHARACTER_FIRST,
      );
    expect(level(5999)).toBe(2);
    expect(level(6000)).toBe(3);
  });
});

describe("readCaptain", () => {
  it("maps 1103 to Gran or Djeeta, undefined when unset", () => {
    const captain = (value?: number) =>
      readCaptain(
        unitStore(
          value === undefined ? {} : { [SAVE_ENTITY]: [[CAPTAIN, value]] },
        ),
      );
    expect(captain(1)).toBe("PL0000");
    expect(captain(2)).toBe("PL0100");
    expect(captain()).toBeUndefined();
  });
});

describe("playableCharacters", () => {
  it("skips NPCs, unused rows and the captain not picked", () => {
    const units = unitStore({
      [SAVE_ENTITY]: [[CAPTAIN, 2]],
      [CHARACTER_FIRST]: [[CHARACTER_KEY, hashId("PL0000")]],
      [CHARACTER_FIRST + 1]: [[CHARACTER_KEY, hashId("PL0100")]],
      [CHARACTER_FIRST + 2]: [[CHARACTER_KEY, hashId("PL0300")]],
      [CHARACTER_FIRST + 3]: [[CHARACTER_KEY, hashId("NP0000")]],
      [CHARACTER_FIRST + 4]: [[CHARACTER_KEY, hashId("SLOT01")]],
      [CHARACTER_FIRST + 5]: [[CHARACTER_KEY, hashId("PL000B")]],
    });
    expect(playableCharacters(units).map((c) => c.character)).toEqual([
      "PL0100",
      "PL0300",
    ]);
  });
});

describe("joinedCharacters", () => {
  it("keeps playable characters with bit 0 of 1305 set", () => {
    const units = unitStore({
      [CHARACTER_FIRST]: [
        [CHARACTER_KEY, hashId("PL0300")],
        [CHARACTER_FLAGS, 1],
      ],
      [CHARACTER_FIRST + 1]: [
        [CHARACTER_KEY, hashId("PL2600")],
        [CHARACTER_FLAGS, 0x10],
      ],
      [CHARACTER_FIRST + 2]: [
        [CHARACTER_KEY, hashId("NP0000")],
        [CHARACTER_FLAGS, 1],
      ],
    });
    expect(joinedCharacters(units).map((c) => c.character)).toEqual(["PL0300"]);
  });
});

describe("maxCharacterLevel", () => {
  const open = (key: string, level: number) =>
    SaveSession.open(
      fixtureFile({
        [CHARACTER_FIRST]: [
          [CHARACTER_KEY, hashId(key)],
          [CHARACTER_XP, 1000],
          [CHARACTER_LEVEL, level],
          [CHARACTER_BASE_HP, 150],
          [CHARACTER_BASE_ATTACK, 10],
        ],
      }),
    );

  it("sets XP, level and the chara_status HP and ATK of level 100", () => {
    const session = open("PL1500", 5);
    apply(session, (draft) => maxCharacterLevel(draft, CHARACTER_FIRST));
    const at = session.save.slotData.units.of(CHARACTER_FIRST);
    expect([
      at.get(CHARACTER_XP),
      at.get(CHARACTER_LEVEL),
      at.get(CHARACTER_BASE_HP),
      at.get(CHARACTER_BASE_ATTACK),
    ]).toEqual([8400000, 100, 3739, 741]);
  });

  it("refuses a character at max level or with no level cap", () => {
    expect(() =>
      apply(open("PL1500", 100), (draft) =>
        maxCharacterLevel(draft, CHARACTER_FIRST),
      ),
    ).toThrow("already level 100");
    expect(() =>
      apply(open("NP0100", 1), (draft) =>
        maxCharacterLevel(draft, CHARACTER_FIRST),
      ),
    ).toThrow("no max level");
  });
});

describe("maxMasterLevel", () => {
  const open = (key: string, masterXp: number, marks: number[]) =>
    SaveSession.open(
      fixtureFile({
        [SAVE_ENTITY]: [
          [TROPHY_EARNED, Array<boolean>(1700).fill(false)],
          [TROPHY_PROGRESS, Array<bigint>(1200).fill(0n)],
        ],
        [CHARACTER_FIRST]: [
          [CHARACTER_KEY, hashId(key)],
          [CHARACTER_FLAGS, 0x4001],
          [CHARACTER_MASTER_XP, masterXp],
          [CHARACTER_MASTER_BREAK_MARKS, marks],
        ],
        1: [
          [TUTORIAL_WINDOW_KEY, hashId("TU_SKL_BD")],
          [TUTORIAL_WINDOW_FLAGS, 0],
          [TUTORIAL_MENU_KEY, hashId("TUTORIAL_MENU_SKL_BD")],
          [TUTORIAL_MENU_FLAGS, 0],
          [TIP_KEY, 0x19f49618],
          [TIP_FLAGS, 2],
        ],
      }),
    );

  it("sets master level 55 with the cap break marks and badges, MSP untouched", () => {
    const session = open("PL0200", 0, [0, 2]);
    apply(session, (draft) => maxMasterLevel(draft, CHARACTER_FIRST));
    const units = session.save.slotData.units;
    const at = units.of(CHARACTER_FIRST);
    expect(at.get(CHARACTER_MASTER_XP)).toBe(3309499);
    expect(units.values(CHARACTER_FLAGS, CHARACTER_FIRST)).toEqual([0x6001]);
    expect(at.get(CHARACTER_MASTER_BREAK_MARKS)).toEqual([5, 2]);

    const earned = units.of(SAVE_ENTITY).get(TROPHY_EARNED);
    const progress = units.of(SAVE_ENTITY).get(TROPHY_PROGRESS);
    expect(earned.flatMap((e, i) => (e ? [i] : []))).toEqual([
      846, 855, 856, 857, 858, 859, 860, 861, 862, 1464, 1465,
    ]);
    expect([
      progress[650],
      progress[654],
      progress[655],
      progress[656],
    ]).toEqual([0n, 50n, 0n, 0n]);
    expect([progress[1053], progress[1054]]).toEqual([50n, 5n]);
  });

  it("finishes the master level tutorial, which a maxed character cannot", () => {
    const session = open("PL0200", 0, [0, 0]);
    apply(session, (draft) => maxMasterLevel(draft, CHARACTER_FIRST));
    const units = session.save.slotData.units;
    expect(units.values(TUTORIAL_WINDOW_FLAGS, 1)).toEqual([1]);
    expect(units.values(TUTORIAL_MENU_FLAGS, 1)).toEqual([1]);
    expect(units.values(TIP_FLAGS, 1)).toEqual([3]);
  });

  it("refuses a character at master level 55 or with no master level", () => {
    expect(() =>
      apply(open("PL0200", 3309499, [0, 0]), (draft) =>
        maxMasterLevel(draft, CHARACTER_FIRST),
      ),
    ).toThrow("already master level 55");
    expect(() =>
      apply(open("NP0100", 0, [0, 0]), (draft) =>
        maxMasterLevel(draft, CHARACTER_FIRST),
      ),
    ).toThrow("no master level");
  });
});

describe("unlockCharacter", () => {
  const open = () =>
    SaveSession.open(
      fixtureFile({
        [SAVE_ENTITY]: [
          [CAPTAIN, 1],
          [TROPHY_EARNED, Array<boolean>(1700).fill(false)],
          [TROPHY_PROGRESS, Array<bigint>(1200).fill(0n)],
          [TROPHY_CHARACTER_LEVEL, Array<number>(28).fill(0)],
        ],
        [CHARACTER_FIRST]: [
          [CHARACTER_KEY, hashId("PL0200")],
          [CHARACTER_FLAGS, 1],
          [CHARACTER_LEVEL, 100],
        ],
        [CHARACTER_FIRST + 1]: [
          [CHARACTER_KEY, hashId("PL0300")],
          [CHARACTER_FLAGS, 1],
          [CHARACTER_LEVEL, 100],
        ],
        [CHARACTER_FIRST + 2]: [
          [CHARACTER_KEY, hashId("PL1200")],
          [CHARACTER_FLAGS, 0x10],
          [CHARACTER_XP, 0],
          [CHARACTER_LEVEL, 1],
          [CHARACTER_BASE_HP, 148],
          [CHARACTER_BASE_ATTACK, 8],
        ],
        [CHARACTER_FIRST + 3]: [
          [CHARACTER_KEY, hashId("PL1900")],
          [CHARACTER_FLAGS, 0],
          [CHARACTER_LEVEL, 1],
        ],
      }),
    );

  it("joins at level 100 and writes the level, crew level and last raised trophies", () => {
    const session = open();
    apply(session, (draft) => unlockCharacter(draft, CHARACTER_FIRST + 2));
    const units = session.save.slotData.units;
    const at = units.of(CHARACTER_FIRST + 2);
    expect([
      units.values(CHARACTER_FLAGS, CHARACTER_FIRST + 2)![0],
      at.get(CHARACTER_XP),
      at.get(CHARACTER_LEVEL),
    ]).toEqual([0x11, 8400000, 100]);

    const save = units.of(SAVE_ENTITY);
    const progress = save.get(TROPHY_PROGRESS);
    expect(save.get(TROPHY_CHARACTER_LEVEL)[11]).toBe(100);
    expect([progress[144], progress[219], progress[1028]]).toEqual([
      100n,
      300n,
      100n,
    ]);
    expect(save.get(TROPHY_EARNED).flatMap((e, i) => (e ? [i] : []))).toEqual([
      278, 279, 280, 281, 426, 1435,
    ]);
    expect([progress[501], progress[1018]]).toEqual([0n, 1n]);
    expect(canUnlockCharacter(units, CHARACTER_FIRST + 2)).toBe(false);
  });

  it("unlocks every locked Crewmate menu character, once", () => {
    const session = open();
    expect(canUnlockAllCharacters(session.save)).toBe(true);
    apply(session, (draft) => unlockAllCharacters(draft));
    const units = session.save.slotData.units;
    expect(units.values(CHARACTER_FLAGS, CHARACTER_FIRST + 2)).toEqual([0x11]);
    expect(units.values(CHARACTER_FLAGS, CHARACTER_FIRST + 3)).toEqual([0]);
    expect(canUnlockAllCharacters(session.save)).toBe(false);
  });

  it("refuses a crew member and a character outside the Crewmate menu", () => {
    const session = open();
    const units = session.save.slotData.units;
    expect(canUnlockCharacter(units, CHARACTER_FIRST + 1)).toBe(false);
    expect(canUnlockCharacter(units, CHARACTER_FIRST + 3)).toBe(false);
    expect(() =>
      apply(session, (draft) => unlockCharacter(draft, CHARACTER_FIRST + 3)),
    ).toThrow("cannot be unlocked");
  });
});

describe("joinCharacterAt", () => {
  const open = () =>
    SaveSession.open(
      fixtureFile({
        [CHARACTER_FIRST]: [
          [CHARACTER_KEY, hashId("PL1900")],
          [CHARACTER_FLAGS, 0],
          [CHARACTER_XP, 100],
          [CHARACTER_LEVEL, 1],
          [CHARACTER_BASE_HP, 10],
          [CHARACTER_BASE_ATTACK, 5],
        ],
      }),
    );

  it("sets the flags and the level row", () => {
    const session = open();
    apply(session, (draft) =>
      joinCharacterAt(
        draft,
        CHARACTER_FIRST,
        { joined: true, storyPlayed: true },
        { level: 37, xp: 184474, hp: 1107, attack: 145 },
      ),
    );
    const at = session.save.slotData.units.of(CHARACTER_FIRST);
    expect(at.get(CHARACTER_FLAGS)).toEqual(
      expect.objectContaining({ joined: true, storyPlayed: true }),
    );
    expect(at.get(CHARACTER_LEVEL)).toBe(37);
    expect(at.get(CHARACTER_XP)).toBe(184474);
    expect(at.get(CHARACTER_BASE_HP)).toBe(1107);
    expect(at.get(CHARACTER_BASE_ATTACK)).toBe(145);
  });

  it("leaves the level alone without a row", () => {
    const session = open();
    apply(session, (draft) =>
      joinCharacterAt(draft, CHARACTER_FIRST, { joined: true }),
    );
    const at = session.save.slotData.units.of(CHARACTER_FIRST);
    expect(at.get(CHARACTER_FLAGS).joined).toBe(true);
    expect(at.get(CHARACTER_LEVEL)).toBe(1);
    expect(at.get(CHARACTER_XP)).toBe(100);
  });
});
