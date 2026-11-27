# Read flow

The library turns a `SaveData*.dat` file into typed objects in two stages. `readSave` parses the whole file into generic units. A domain reader then picks the units for one feature and interprets them.

```ts
const save = readSave(bytes);
const archives = readArchives(save.slotData.units);
```

## Stage 1, core

`readSave` in `packages/core/read-save.ts` runs three steps. None of them know what a unit means.

### Container

`readContainer` in `packages/core/container.ts` reads the 0x34 byte header. It holds the main and sub versions, the Steam ID, and the offset and size of SystemData and SlotData. It cuts both sections out of the file. The last 0x14 bytes of SlotData are a footer that gives the offset and byte count of the ten xxHash64 checksums. `readContainer` reads the checksums and trims them off, so `slotData` ends at the FlatBuffer.

Every offset and size gets checked against the file. A section out of bounds or a footer that does not line up throws `SaveFormatError`. Its `issue` holds a `code` naming the failed check and that check's parameters, such as `{ code: "outOfBounds", what: "SlotData", at, size, length }`, so callers phrase the reason in their own language. The library holds no text for them; the message is the code and its parameters.

### FlatBuffer

`decodeSaveDataBinary` in `packages/core/save-data-binary.ts` decodes each section. The root table has a version field, absent in SystemData, then one vector per value type in this order.

`bool`, `byte`, `ubyte`, `short`, `ushort`, `int`, `uint`, `long`, `ulong`, `float`

Each vector entry is a unit table with an attribute, an entity and a value vector of that type. The decoder returns them as a flat list.

```ts
{ valueType: "uint", attribute: 7902, entity: 3, values: [3] }
```

### Unit store

`UnitStore` in `packages/core/unit-store.ts` indexes the units by attribute, then entity. It throws if one attribute appears under two value types, or if an attribute and entity pair appears twice.

Every method addressing an attribute takes a typed attribute and throws if the save stores it as another value type.

| Method                                    | Returns                                              |
| ----------------------------------------- | ---------------------------------------------------- |
| `of(entity)`                              | A cursor reading typed attributes at that entity     |
| `get(attribute, entity)`                  | One unit, or undefined                               |
| `values(attribute, entity)`               | The unit's values, or undefined                      |
| `entitiesWith(attribute, range?)`         | Entities holding an attribute, ascending             |
| `entitiesWhere(attribute, value, range?)` | Entities whose first value equals `value`, ascending |
| `attributes()`                            | Attributes present with their value types, ascending |

The result is a `Save` with `header`, `checksums`, `systemData` and `slotData`. Each section has a `version` and a `units` store.

## Stage 2, domains

Each domain is a package under `packages/` (sigil, weapon, character, journal and the rest), named `@gbfr/<domain>`. Its `index.ts` re-exports the read side, and `edit.ts`, where the domain has one, is the `@gbfr/<domain>/edit` entry. Its `package.json` lists the packages it imports. A domain holds two main files.

- `attributes.ts` names the attribute numbers, the entity ranges and the flag bits, and states the value type each attribute is stored as. It says where a thing lives and nothing about reading it, so reading and writing can both build on it.
- `read.ts` holds the record type and the functions producing it.

`packages/save` holds what spans several domains: the compositions `readInventory` and `readCharacterData`, and validation. The edit session, `SaveSession`, is in `packages/core/session.ts`, the `@gbfr/core/session` entry. Each domain's `data.gen.ts` and `packages/tables/data.gen.ts` map key hashes back to game table keys; `pnpm gen:data` generates these files, `scripts/gen-data.ts` calling one generator per domain in `scripts/gen/`. `packages/tables` holds the key tables several domains share, built over `packages/tables/data.gen.ts`. `packages/workflows` holds the edits writing several domains, composed from the domains' own edits. Every edit takes a `Draft`; only core and `packages/gbfr-save-editor` import the session. `packages/gbfr-save-editor` is the public entry over all of them: `.` exports everything that reads, `./edit` only write code. The `read-write/imports` lint rule keeps read code from importing write code, and `edit-entry/imports` limits `packages/gbfr-save-editor/edit.ts` to write specifiers.

### Typed attributes

An attribute is declared once, with its number, its value type and how its values become a field.

```ts
export const SIGIL_ID = Attribute.uint(2702);
export const SIGIL_KEY = keyAttribute(2703, GEMS);
export const SIGIL_LEVEL = Attribute.int(2704);
export const SIGIL_FLAGS = Attribute.flags(2707, { locked: 1, seen: 2 });
```

A reader positions on an entity and reads through them. The value type is checked against the unit, so a mismatch throws instead of returning a wrong number.

```ts
const at = units.of(entity);
at.get(SIGIL_LEVEL); // number
at.get(SIGIL_FLAGS); // { locked: boolean, seen: boolean }
```

An attribute also writes. `draft(units)` from `@gbfr/core/draft` returns a `Draft` that holds writes until `SaveSession.commit` applies them, all or none. `draft.of(entity).set(attribute, value)` stores the values, and reads through the draft return them. Flags merge into the unit's current bits and keep the bits with no name. `replace` ignores the current bits and starts from 0. A list takes any length.

```ts
const pending = draft(session.save.slotData.units);
const at = pending.of(entity);
at.set(SIGIL_LEVEL, 15);
at.set(SIGIL_FLAGS, { seen: true }); // other bits stay
at.replace(SIGIL_FLAGS, { locked: true }); // every other bit becomes 0
session.commit(pending);
```

`commit` changes the units only. `export` encodes SlotData again with `encodeSaveDataBinary`, which lays the units out as the game's builder does (see [`live-save.md`](live-save.md#slot-data-write)), so an unedited save exports byte for byte. The checksums and footer follow the new FlatBuffer, zeros fill the rest of the SlotData space, and the header takes the new size and Steam ID. The checksum `SAVE_HASHSEED` selects is recomputed; the other nine keep their values. `pnpm check:save` re-encodes each FlatBuffer of a save and rejects one that differs.

`keyAttribute` resolves a hash to its archive key. `keyOf` in `packages/core/keys.ts` does the lookup and takes the table as a parameter, so it holds no table of its own. It returns undefined for the hash of an empty string, which marks an empty slot. A hash missing from the table comes back as `#` plus 8 hex digits.

### Record coordinates

Every record carries the entity it was read from, and its id where it has one. The entity is the address a write would patch. The id is what equip positions point at, and it is not the entity: `entity - range start` never equals the id in a played save.

```ts
{ entity: 30417, id: 4021, key: "GEM_101_01", level: 15, ... }
```

### The usual shape

1. List the entities holding the key attribute with `entitiesWith`, narrowed by an `EntityRange` where the attribute serves more than one feature.
2. Position on each with `of`, and read the key. An empty slot reads as undefined and is skipped.
3. Read the related attributes at the same entity, or at one derived from it, such as a character's mastery block.
4. Return the record with its entity.

### Example, Journal Archives

`readArchives` in `packages/journal/read.ts` reads attribute 7901 for the archive key and 7902 for its flags. Units with the same entity belong to one entry. Suppose SlotData holds these units.

| Attribute | Entity | Type | Values         |
| --------- | ------ | ---- | -------------- |
| 7901      | 0      | uint | `[0x00178066]` |
| 7902      | 0      | uint | `[3]`          |
| 7901      | 1      | uint | `[0x0326a9e4]` |
| 7902      | 1      | uint | `[1]`          |

For entity 0, `ARCHIVE_KEY` resolves `0x00178066` to `ARC_OTHER_004`. `ARCHIVE_FLAGS` reads `[3]` against `{ unlocked: 1, seen: 2 }`, so the entry is unlocked and seen. Entity 1 has only the unlocked bit, and the game shows it with the new mark.

```ts
[
  { key: "ARC_OTHER_004", unlocked: true, seen: true },
  { key: "ARC_OTHER_066", unlocked: true, seen: false },
];
```

### Example, profile

`readProfile` in `packages/profile/read.ts` needs no key lookup. It reads one value at a fixed address, attribute 4901 at entity 10600, and falls back to 0 when the unit is missing.

```ts
units.of(PROFILE_FIRST).get(PROFILE_QUESTS_CLEARED);
```
