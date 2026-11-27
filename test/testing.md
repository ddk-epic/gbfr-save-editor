# Testing

Every test builds the save data it needs in memory. No test reads a `SaveData*.dat`, so the suite runs the same on any checkout.

A fixture is not mock data. Its keys are real game keys and its tables are the generated ones, so a reader resolving a key in a test runs the lookup it runs on a real save. Only the layout and the values are chosen: which entity holds what, a level of 100, a count of 3, a level of 11 to trip a check.

```
pnpm test
```

## Imports

Tests import packages through their entries (`@gbfr/core`, `@gbfr/core/session`, `gbfr-save-editor/testing`), declared as `workspace:*` devDependencies of the root package. The `no-restricted-imports` rule for `test/**` in `eslint.config.js` forbids relative imports into `packages/`, except `packages/tables/data.gen`, whose key tables no entry exports.

## Fixtures

`packages/gbfr-save-editor/testing.ts` builds units from typed attributes. A value that is not an array stands for a unit holding that one value.

```ts
const units = unitStore({
  [SIGIL_FIRST]: [
    [SIGIL_ID, 71],
    [SIGIL_KEY, hashId("GEEN_158_13")],
  ],
});
```

- `unitStore(entities)` gives a `UnitStore`, the seam every reader takes.
- `fixtureSave({ slotData })` wraps one in a `Save` with a valid header and checksums, for `validateSave`. `header` overrides single header fields.
- `sampleUnits()` holds one character, one item and one sigil, for anything reading across domains.
- `fixtureFile(entities)` gives the bytes of a whole save file around the units, for `readSave` and `SaveSession`. Its FlatBuffers come from `encodeSaveDataBinary`, in the game's layout, and the file ends 64 KiB past SlotData instead of at the game's 0x1600000 bytes. It computes the checksum `SAVE_HASHSEED` selects when the units hold one.

`hashId(key)` stores a key the way the save does. The key has to come from the table the attribute reads against, or the reader warns and keeps the hash: `SKILL_000_00` is a gem trait, not one of the skills a loadout equips. The `data.gen.ts` files are the list to pick from.

## Layout

| Path                    | Holds                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `test/core/`            | The container, the FlatBuffer encoder, the unit store, the hashes, and `SaveSession`: commits, export and the checksum it recomputes |
| `test/domains/`         | One file per `packages/<domain>` package with a reader or checks worth pinning                                                       |
| `test/read/`            | The readers spanning domains, and their checks                                                                                       |
| `test/save/`            | The compositions and validation in `packages/save`                                                                                   |
| `test/data.test.ts`     | The generated `data.gen.ts` tables on their own, no reader and no save                                                               |
| `test/validate.test.ts` | `validateSave` over a whole save                                                                                                     |

The edits in `packages/workflows` are tested in the `test/domains/` file of the domain they act on.

A function belongs to the test of the module that exports it, whatever table it reads. `questOrder` indexes `QUEST_COUNTER`, so it is tested in `test/domains/quest.test.ts`, while `test/data.test.ts` holds the claims about `QUEST_COUNTER` itself.

## Gaps

Reading bytes the game wrote has no test: `readSave` reads fixture files, whose layout is the test encoder's. `pnpm check:save` runs it over real files, and the app runs it on every save opened.

`readRecentPlayers` is read by no test. The rest of the readers are covered by their own domain test or through `readInventory` and `readCharacterData`, whose fixtures hold a row per collection.
