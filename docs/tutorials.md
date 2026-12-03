# Tutorials

Two lists, a key unit per entity with a flags unit beside it.

| Attribute | Name                    | Type   | Entities | Holds                                  |
| --------- | ----------------------- | ------ | -------- | -------------------------------------- |
| 5901      | `TUTORIAL_WINDOW_KEY`   | `uint` | 0-299    | Hash of a `tutorial_window.Key`        |
| 5902      | `TUTORIAL_WINDOW_FLAGS` | `uint` | 0-299    | Flags of the window at the same entity |
| 6001      | `TUTORIAL_MENU_KEY`     | `uint` | 0-299    | Hash of a `tutorial_menu.Key`          |
| 6002      | `TUTORIAL_MENU_FLAGS`   | `uint` | 0-299    | Flags of the menu at the same entity   |

- The empty hash fills the unused entities of 5901 and 6001.
- 6001 lists each distinct `tutorial_menu.Key` once; the table repeats keys across its rows.
- 5901 also holds hashes that are no `tutorial_window.Key`.

| Bit | Value | Name       | Holds                                                          |
| --- | ----- | ---------- | -------------------------------------------------------------- |
| 0   | 1     | `unlocked` | The tutorial is available. It does not mean the window showed. |

- `TU_PHOTO` and `TUTORIAL_PHOTO` set bit 0 with no window on screen. `TU_LIMITBREAK` and `TUTORIAL_LIMITBREAK` set it as the Over Mastery window appears.
- Bits above 0 have not been seen set.

## Clearing hints

`clearHints` sets bit 0 on each hint below wherever the save holds it, and keeps the row's other bits. It does not depend on the story position, and running it again changes nothing. A hint marked this way does not show as a pop-up when its trigger comes.

| Unit | Name                       | Rows marked                                                               | Left out                                                  |
| ---- | -------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------- |
| 5902 | `TUTORIAL_WINDOW_FLAGS`    | 155 of the 199 `tutorial_window` keys                                     | The 43 not seen shown in play, and `TU_SMN_EQUIP`         |
| 6002 | `TUTORIAL_MENU_FLAGS`      | 88 of the 96 `tutorial_menu` keys                                         | The 7 not seen finished in play, and `TUTORIAL_SMN_EQUIP` |
| 7302 | `INFORMATION_DIALOG_SHOWN` | 13 of the 20 `infomation_dialog` keys                                     | The 7 not seen shown in play                              |
| 8702 | `TIP_FLAGS`                | The tips repeating a marked window, and 31 more that unlock beside a hint | Every other tip                                           |

`TU_SMN_EQUIP` and `TUTORIAL_SMN_EQUIP` run inside story quest `0010B002`, which gives summons and items along them.

Six menu tutorials walk the player through an action over 17 to 34 `tutorial_menu` rows: `TUTORIAL_MENU_SKL_BD`, `TUTORIAL_SMN_EQUIP`, `TUTORIAL_WEP_STR`, `TUTORIAL_MENU_ENHANCE`, `TUTORIAL_TRADE` and `TUTORIAL_MENU_FORMATION`. Most others have two rows.

`TU_AWEAPON_UPGRADE` sets bit 0 as `ShopWeaponLimitBreak` unlocks, in one write with `TU_AWEAPONLEAD` and the 8701 hashes `NOTE_WINDOW_TIPS_81` and `0x94E09A15`. `TUTORIAL_AWEAPON_UPGRADE` sets it later, on its own. `TUTORIAL_CHARATICKET` also moves with no window or tip beside it.

`TUTORIAL_PAD_ASSSGN`, `MultiPurposeId` `FirstControllerTypeSetting`, is taken as the interact and check mapping window by its timing and row, not by its text.

## Master level tutorial

`TUTORIAL_MENU_SKL_BD` is a guided tutorial after story quest `0010B002`. It has the player raise the master level of a character and does not go on without it, so a character at master level 55 locks the game in it. A save past `0010B002` with the menu's bit 0 clear starts it on loading into town.

The game sets bit 0 of 5902 at `TU_SKL_BD` and `TU_SKL_BD_GET_LV`, of 8702 at tips `0x19F49618` and `0x7835496E`, and of 6002 at `TUTORIAL_MENU_SKL_BD` as it ends. `maxMasterLevel` sets the same five. Master levels count in play only with that 6002 bit set and `0010B002` cleared (`FUN_1402dbb10`).

## Information dialogs

| Attribute | Name                       | Type   | Entities | Holds                              |
| --------- | -------------------------- | ------ | -------- | ---------------------------------- |
| 7301      | `INFORMATION_DIALOG_KEY`   | `uint` | 0-63     | Hash of an `infomation_dialog.Key` |
| 7302      | `INFORMATION_DIALOG_SHOWN` | `uint` | 0-63     | 1 once the dialog has shown        |

- All 20 `infomation_dialog` rows are held at entities 0-19, and the empty hash fills the rest.
- `infomation_dialog.DialogId` names a `dialog` row holding the title and body.
- 7302 goes from 0 to 1 at `DLG_SHOP_GET_CHARA_TICKET` with a Crewmate Card reward, and at the two rows with `QuestID` `00109001` just after that quest's first checkpoint.
- A save with both notices unmarked shows "New Memories Added" and "New Options Added" on returning to play.

## Feature dialogs

The dialogs `ui::fsm::action::DialogFeatureUnlock` (`FUN_141bd9030`) shows at the shops and the blacksmith. Each has one unit at entity 0. Bit 0 set means the dialog is waiting, and showing it clears the bit. 7311 also takes bit 1 once shown.

| Attribute | Type   | Dialog     | Title                                                         |
| --------- | ------ | ---------- | ------------------------------------------------------------- |
| 7308      | `int`  | `62DEF6D2` | New Sigil Transmutations Available                            |
| 7309      | `int`  | `69FF6970` | New Weapons Available                                         |
| 7310      | `int`  | `EBFF0C18` | New Treasure Trade Items Available                            |
| 7311      | `int`  | `E5CA81AD` | Weapon Transcendence                                          |
| 7312      | `int`  | `5AE7D788` | New weapon collection bonuses, no title                       |
| 7313      | `uint` | `0CE6CEDC` | Forging Terminus Weapons                                      |
| 7314      | `uint` | `2FE1DE60` | Forging Terminus Weapons, for the Endless Ragnarok characters |

- 7307, an `int`, goes from -1 on a new save to 2 with the story. The trade rows of 4003 take flags in the same write, and 7308, 7309 and 7310 can be set in it. The code that writes it has not been found.
- 7313 is set as `ShopWeaponLimitBreak` unlocks in 7103, and 7311 and 7312 as `ShopRebuild` does.
- On the first load into town of a save moved ahead in the story, the game brings 7307, the trade rows and the 7103 menus up to date and queues the dialogs that apply. The story edits and `clearHints` do not write them.
