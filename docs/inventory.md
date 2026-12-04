# Inventory

The inventory spans six unit lists in SlotData.

| List         | Attribute of the key | Entities    | Units | Empty entry           |
| ------------ | -------------------- | ----------- | ----- | --------------------- |
| Items        | 1801                 | 0-499       | 500   | key is the empty hash |
| Curios       | 2002                 | 0-998       | 999   | key is the empty hash |
| Summons      | 1456                 | 0-999       | 1000  | summon id 0           |
| Sigils       | 2702                 | 30000-35099 | 5100  | id 0                  |
| Weapons      | 2802                 | 40000-40255 | 256   | id 0                  |
| Wrightstones | 2102                 | 50000-54999 | 5000  | key is the empty hash |

Every list has its full unit count in every save, a new game included. Curios, summons and weapons in use fill their list from the first unit with no gaps. Sigils and wrightstones in use can have empty units between them.

## Currencies

Rupies are 1104 and mastery points 1112, each an `int` at entity 0. The game caps rupies at 999,999,999 (`FUN_140382750` clamps every change) and MSP at 9,999,999. The item rows Rupie, Mastery Point, Conflux Point and Resonance Point (`ItemCategoryId` 10) hold a count of 0.

## Items

| Attribute | Name            | Type   | Holds                                    |
| --------- | --------------- | ------ | ---------------------------------------- |
| 1801      | `ITEM_KEY`      | `uint` | `item.Key` hash, one value               |
| 1802      | `ITEM_COUNT`    | `int`  | Count                                    |
| 1803      | `ITEM_FLAGS`    | `uint` | Flags                                    |
| 1804      | `ITEM_ACQUIRED` | `uint` | The acquisition counter when last gained |

All four attributes cover entities 0-499. 1805 `ITEM_ACQUIRED_LAST`, a `uint` at entity 0, is the acquisition counter: gaining an item adds 1 to it and stores the new value in the item's 1804. It equals the highest 1804.

1806 `INVENTORY_TABS`, a `uint` at entity 0, holds bits that add item menu tabs (`ui::component::ControllerInventoryList`): bit 0 (`first`) adds the first tab, bit 1 the third and bit 2 a later one. The second tab is always there, and bit 3 is read elsewhere (`FUN_140441510`). Bit 0 is set with the first items gained on a new game.

- Units 0-447 hold the 448 `item` rows, each row exactly once.
- Units 448-499 hold the empty hash, with count 0 and flags 0.
- A row never held still has its unit, with count 0.

Unit order does not follow `item.SortOrder`, and it is not the same in every save. The unit a row sits at is not a stable key; the `item.Key` is.

### Flags

1803 uses bits 0, 2, 3 and 5. No other bit is set.

| Bit | Value | Name              | Set on                                                |
| --- | ----- | ----------------- | ----------------------------------------------------- |
| 0   | 1     | `ITEM_WISH_LIST`  | Wish list items                                       |
| 1   | 2     | not named         | Unused, set on no item                                |
| 2   | 4     | `ITEM_FIELD_NOTE` | Items with a Field Notes Treasure page                |
| 3   | 8     | `ITEM_SEEN`       | Items whose new mark is cleared                       |
| 4   | 16    | not named         | Unused, set on no item                                |
| 5   | 32    | `ITEM_KEY_ITEM`   | Key items (`ItemCategoryId` 14) only, set when gained |

- Every item with a count above 0 has bit 2.
- Every item with bit 3 has bit 2.
- A key item's bit 3 can clear with its count unmoved. `ITEM_70_0001` does as Chapter 4 starts, `ITEM_70_0003` just before `00107001` clears.
- Every item with bit 0 has bit 3 and sits in the treasures tab. At most 20 items have bit 0.
- Held potions (`ItemCategoryId` 5), wrightstone items (6) and the Gold Badge Ticket (13) never have bit 3. At a count of 0 their flags are 0 or 4.
- A held potion's count goes down on use and returns to a set number as a quest starts or ends: `item_consume.DefaultAmount` plus the bonuses of the character in control at that moment. Each use adds 1 to `TROPHY_PROGRESS` (5815) at 445.
- `ITEM_13_0000` Green Potion has `DefaultAmount` 3. Two mastery nodes on `limit_bonus` `2E9189B1` "Green Potion Stock Up" add 1 each, so a character holding both restocks it to 5. The Potion Hoarder sigil trait also adds to the count, for the character in control only.

### Tabs

The item menu tab follows `item.SortOrder`. `itemTab` derives it. The ranges and row counts come from the `item` table.

| Tab       | SortOrder | Rows | First              | Last                   |
| --------- | --------- | ---- | ------------------ | ---------------------- |
| Treasures | 100-922   | 255  | Fortitude Shard    | Supreme Weapon Essence |
| Key items | 2000-2201 | 64   | Life Link          | Espada Preciosa        |
| Neither   | 3000-3073 | 74   | wrightstone items  |                        |
| Neither   | 99779 on  | 57   | `IsVisible` 0 rows |                        |

The key items at 2200 and 2201 are character outfits: `78F45EE8` The Black Butterfly for `PL1400` and `A788C302` Espada Preciosa for `PL2200`. `dlc` lists each beside its character, in packs 58 and 59.

Every save holds a unit for each of the 74 wrightstone item rows, a new game included, whether or not the player has a stone of that key.

### Max treasures

`maxTreasures` raises every treasure below its count and lowers none. A raised row takes 1803 bits 2 and 3, and a row with 1804 at 0 takes the next 1805. 1806 takes bit 0.

| Rows                                                 | Count |
| ---------------------------------------------------- | ----- |
| `ITEM_21_0000` Knickknack Voucher                    | 99999 |
| `ITEM_23_0000` Crewmate Card                         | 99    |
| `ITEM_23_0001`-`0007`, one character's Crewmate Card | 1     |
| `ITEM_19_0001`-`0004` Curio                          | Kept  |
| Every other treasure                                 | 999   |

### Treasure count

`setTreasureCount` sets one treasure's count, from 0 to 999, or to 99999 for `ITEM_21_0000` Knickknack Voucher. These are the caps of `FUN_1403503a0`, so Crewmate Cards take up to 999 too. Curios are left out: each one is its own entry in 2002.

- A raised count writes the same units as `maxTreasures`.
- A lowered count writes 1802 only.

### Dark wee pincers

| Attribute | Name                | Type   | Entities | Holds                                      |
| --------- | ------------------- | ------ | -------- | ------------------------------------------ |
| 7807      | `DARK_PINCER_ID`    | `uint` | 0-127    | `collectibles_crabnew` id, 0 when unused   |
| 7808      | `DARK_PINCER_FLAGS` | `uint` | 0-127    | Bit 0 once the pincer in 7807 is collected |

7807 holds the 20 ids of the table in row order, from entity 0. Collecting a pincer (`FUN_14357b670`, `FUN_1404430a0`) sets its 7808 bit 0 and adds 1 to the count of `9FBA96D1` Dark Wee Pincer, which takes 1803 bits 2 and 5 and the next 1805. `TROPHY_PROGRESS` (5815) at 992 and 1055 hold the number collected. The first one also sets bit 0 of 5902 at window `77A64542` and of 8702 at tip `0xFE22112B`.

Siero's shop (`FUN_1436c7a00`) raises an item count below the number of 7808 marks, and takes the trophy counts again from the marks.

`collectDarkPincers` writes the same units for every pincer left and earns the trophies: 1342-1345 from 992, and 1466, 1487 and 1488 from 1055. It leaves 1113, which holds the Steam achievements, to the game. Handing the pincers to the boy is left to play.

### Fixed counts

- The 57 rows with `IsVisible` 0 have count 0 and flags 0.
- `ITEM_13_0004`, `ITEM_33_0001` and `ITEM_33_0004` have no `ItemName`, count 0 and flags 0.
- The eleven `ITEM_50_*` rows, Windcrest to Desert Oil and the `ITEM_50_0011` Evergreen Crystal Fragment, have count 0. A save holding an Evergreen Crystal Fragment holds `ITEM_70_0011`.
- Life Link, Lyria's Journal and Sky Map Piece have count 1.
- Counts are never negative. They stay within `item_category.MaxHoldable`, with Wee Pincer (`ITEM_60_0000`) as the exception: its category allows 1, and the saves that hold it have 45.
- `58FC9B99` Transmarvel Voucher caps at 999, below the 99999 of its category. `FUN_1403503a0`, the per-item cap lookup, returns 999 for it before reading the category.

## Curios

A curio's tier is its `item.Key`, `ITEM_19_0001` to `ITEM_19_0004`, in 2002. Curios run oldest first.

| Attribute | Name           | Type   | Holds                                                         |
| --------- | -------------- | ------ | ------------------------------------------------------------- |
| 2001      | not named      | `uint` | At entity 0 only, the find number of the newest curio         |
| 2002      | `CURIO_KEY`    | `uint` | `item.Key` of the tier, the empty hash on an unused unit      |
| 2003      | `CURIO_SERIAL` | `uint` | Find number, counting up across the save, 0 on an unused unit |
| 2004      | not named      | `int`  | Always 0                                                      |

A curio's reward is rolled when the curio is found. It sits at entity curio unit \* 100 + entry, entries 0-4.

| Attribute | Name                 | Type   | Holds                                                   |
| --------- | -------------------- | ------ | ------------------------------------------------------- |
| 1901      | `CURIO_REWARD_KEY`   | `uint` | The reward's key, by entry                              |
| 1902      | not named            | `int`  | 1 on the entry holding the reward, 0 elsewhere          |
| 1903      | `CURIO_REWARD_SEED`  | `uint` | Seed of the traits rolled at appraisal, 0 on a material |
| 1904      | `CURIO_REWARD_LEVEL` | `int`  | Sigil level                                             |

| Entry | Reward      | 1901                             |
| ----- | ----------- | -------------------------------- |
| 0     | Material    | `item.Key`                       |
| 1     | Sigil       | `gem.Key`                        |
| 2     | Not known   | Never filled                     |
| 3     | Wrightstone | `item.Key` of a wrightstone item |
| 4     | Not known   | Never filled                     |

- Every curio holds exactly one reward.
- A reward sigil's own trait is `gem.SkillId1`. Its second trait is rolled at appraisal from `SkillTypeLotIdForRandom2ndSkill`, with 1903 as the seed.
- Appraising rolls every curio at once and lists the rewards oldest first. A material already listed stacks onto its first appearance.

Every non-empty 2002 key is one of the four tiers. The Curio item rows do not follow the tiers. `ITEM_19_0001` holds the number of curios in the list, all tiers together. `ITEM_19_0002`, `ITEM_19_0003` and `ITEM_19_0004` hold 0.

## Wrightstones

- A stone's key is an `item` row of `ItemCategoryId` 6, a wrightstone item.
- A stone has 0 to 3 traits in its `TRAIT_WRIGHTSTONE` list.
- A wrightstone item's count equals the number of inventory stones with that key. `ITEM_26_0131` is the exception, one below the number of stones in every save that holds it.
- Stones applied to a weapon have no inventory unit and are not in the count.

## Sigils, weapons and summons

Sigil ids are not dense: the highest id in use is far above the number of sigils. Equip positions reference sigils and weapons by their ids, and 1451 references summons by summon id.
