# 5. Save format: versioned JSON text, validated on load, migrated forward

Date: 2027-01-01. Status: accepted.

## Context

The game saves automatically to `localStorage` and lets the player export and import a save
as text. An imported save is user input: it may be truncated, edited by hand, or written by
another version of the game. Loading one must never trap.

## Decision

- **JSON text**, produced and parsed with Blood's `std.json` derive. The same text is used
  for the automatic save and for export and import, so there is one format to test.
- **Named and versioned.** Every save starts with `"format":"blood-factory-save"` and
  `"version":N`. The decoder reads those two fields first and refuses other formats, version
  0 and versions newer than it knows (`LoadError.TooNew`).
- **Compact buildings.** A building is a row of 9 numbers (17 for a furnace or assembler,
  which adds its inventory) instead of an object with named fields. A full 64 x 64 map is
  about 100 KB; a typical game is a few kilobytes.
- **The view travels with the save** (from version 2): a reload, or an import on another
  device, opens where the player was looking.
- **Not in the save:** the ore layer (a function of width, height and seed, ADR 4), the
  conveyor feed sides (derived from the layout), the delivery-rate window and the count of
  what entered the game (recomputed on load so conservation holds by construction).
- **Two layers of checking.** `factory.persistence` checks shape (row lengths, known kinds,
  ranges of the number types) and reports `Malformed`. `factory.sim.World.restore` then
  checks that the snapshot is a possible game (miners on deposits, recipes that match their
  machine, progress and inventories within bounds) and reports `Impossible` with the reason.
- **Migrations go forward only.** The encoder writes the current version. When the format
  changes, the old `SaveVN` struct stays, a function `vN -> vN+1` is added, and the decoder
  chains them. A golden save of each version is kept in the tests and must keep loading.

## Versions

| Version | Adds | Migration from the previous version |
| --- | --- | --- |
| 1 | the world | |
| 2 | `view`: the tile at the centre of the screen, the zoom and the game speed, as whole numbers (thousandths) | `migrate_v1`: every field carried over, no view, so the game opens centred on the map at speed x1 |
| 3 | fifteen items instead of eight: `stock`, `delivered`, `used` and a machine's inventory are lists of 15 numbers | `migrate_item_lists`: new items were added after the existing ones, so every list keeps its numbers and gains zeros |

## Consequences

- Each version has a golden save in `packages/persistence/save_tests.blood`: a real game
  written by that version's encoder. The tests check that the version 1 save loads as the
  same world as the version 2 save, that it continues identically, and that saving it again
  writes version 2. `docs/CONTRIBUTING.md` describes how to add a version.
- The view is data like any other: out-of-range values from a hand-edited save are clamped
  by the camera, and an unknown speed falls back to x1.
- Saves are readable and editable by hand, which also makes them easy to cheat with. That
  is acceptable for a single-player game.
- Undo history and the journal are not saved: a loaded game starts with nothing to undo.
