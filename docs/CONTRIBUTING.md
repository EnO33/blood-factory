# Contributing

How to change the game without breaking what the tests protect. Read
[ARCHITECTURE.md](ARCHITECTURE.md) first for the modules and the direction of their
dependencies.

## Workflow

1. Work on a feature branch; `main` only changes through pull requests.
2. Keep pull requests small: one idea each, with its tests and its documentation.
3. Before pushing, run what CI runs:

   ```sh
   blood run factory.tools.main -- verify --base /blood-factory
   ```

   It must end with the timing table, with `ok: 0 lint findings` on the way.
4. Commit messages follow Conventional Commits. The subject says what changed in simple
   English; the body says why.
5. In the same pull request, update `CHANGELOG.md`, `docs/ROADMAP.md` when an item is
   finished, and whichever of `ARCHITECTURE.md`, `GAME_DESIGN.md` and `PERFORMANCE.md` the
   change touches. A decision worth remembering gets a note in `docs/adr/`.
6. Merge when CI is green. The site is deployed from `main` only, after `verify` passed
   there.

Rules the code keeps:

- No JavaScript written by hand in the page. The game is Blood compiled to WebAssembly
  plus blood-web's own runtime.
- `sim` stays pure: no clock, no storage, no randomness except from the seed, integers
  only. Its `package.blood` says `caps: []` and the compiler holds it to that.
- Everything the player can do to the world is a `Command` with an inverse. Nothing else
  changes a `World` between ticks.
- Errors are values (`Result`, `fails`). Nothing a player can type, tap or paste may trap.
- Every text the player reads is written in every language, with `lang.pick(en, fr)`, at
  the place it is used. Keep building names to ten characters: they label the build bar.
- Numbers in `PERFORMANCE.md` are measurements, with the machine and the method. No
  estimates, and no claim about a device nobody held.

## Where things are

| To change | Look in |
| --- | --- |
| Items, recipes, buildings, costs, levels, balance constants | `packages/content` |
| What a building does each tick | `packages/sim/tick.blood` |
| What the player may do, and refusals | `packages/sim/command.blood` |
| The save text | `packages/persistence/save.blood` |
| How things are drawn | `packages/render/atlas.blood`, `frame.blood` |
| Gestures, tools, the HUD | `packages/ui` |
| Frame loop, saving, menu, tutorial, debug overlay | `packages/app` |
| Page shell and CSS | `packages/site` |
| What CI checks | `packages/tools`, `packages/browser` |

Blood's compiler is the guide for the first two recipes below: the enums are matched
exhaustively, so after adding a variant, `blood check --all-errors` lists every place that
must decide what to do with it.

## Add a recipe

Example: steel, from two iron plates and one coal, in a furnace.

1. If the recipe makes a new item, add the item first (next section).
2. `packages/content/recipes.blood`: add the variant to `Recipe`, raise `RECIPE_COUNT`,
   and add its `RecipeSpec` to `RECIPES` **at the same position as in the enum** (a test
   checks the order). A recipe has at most two inputs. Add its name.
3. Furnaces pick their recipe from what arrives, so two furnace recipes must not share an
   input set; assemblers are told their recipe by the player. Nothing else is needed in
   `sim`: machines read `RECIPES`.
4. The recipe panel and the stock chips are built from the tables, so the HUD follows.
5. Run `blood test packages/content packages/sim`. `content_tests` checks that every
   recipe runs in a machine, takes time and that every item can be made from ore.
6. Describe it in `docs/GAME_DESIGN.md`.

## Add an item

An item is more than a table row, because every per-item array is `ITEM_COUNT` long and
those arrays are in the save.

1. `packages/content/items.blood`: add the variant to `Item`, raise `ITEM_COUNT`, add it to
   `ITEMS`, `Item.index`, `Item.from_index` and `Item.name`.
2. `packages/render/atlas.blood`: add a `Sprite`, give it a free cell (the atlas has 32
   cells, 24 used), map it in `item_sprite` and paint it in `shade`.
3. **The save format changes**: saved games hold `stock`, `delivered`, `used` and each
   machine's inventory as arrays of `ITEM_COUNT` numbers. Add a save version (see below)
   whose migration pads the older arrays with zeros.
4. `blood check --all-errors` finds the rest (fixed-size arrays such as `[u8; 8]`).

## Add a machine

Example: a crusher that turns ore into more ore.

1. `packages/content/buildings.blood`: add the variant to `Kind`, raise `KIND_COUNT`, add
   it to `KINDS`, `Kind.index`, `Kind.from_index`, `Kind.name`, `Kind.summary`, and its
   cost to `COSTS` at the same position.
2. `packages/sim/tick.blood`: the tick has three phases and the new kind needs an answer
   in each. `work` (what it does alone: progress, crafting), `ready` (which item it offers
   to the tile in front of it), `accepts` (which items it takes, from which side). A
   machine that crafts from `RECIPES` can share the furnace's or the assembler's arms.
   Keep the conservation law: an item that leaves an inventory arrives in another one or
   is counted in `used`; `World.is_conserved()` is checked by property tests after every
   step.
3. `packages/sim/layout.blood`: give it a letter, so tests can write layouts as text.
4. `packages/sim/snapshot.blood` and `packages/persistence/save.blood` (`is_machine`): say
   whether it holds an inventory. Machines are saved as 17 numbers, the rest as 9. A new
   kind gets the next index, which older saves never contain, so no migration is needed
   unless the shape of a row changes.
5. `packages/render/atlas.blood`: a `Sprite` (two if it looks different when busy), a
   cell, an arm in `building_sprite` and its painting in `shade`.
6. The build bar is built from `KINDS` and scrolls sideways, so it takes any number of
   buttons. The browser test fails if a build button is smaller than 56 by 44 pixels or
   its name is cut, which is why names stay within ten characters.
   If the player chooses something on the building (a recipe, an item), say so in
   `Kind.has_choice`, `Kind.offers` and `Kind.first_choice`; commands, saves and the
   selection panel follow.
7. Tests: unit tests for its tick in `tick_tests.blood` using a text layout; if it moves
   items between tiles in a new way, a model in `model_tests.blood` like the conveyor's and
   the splitter's.
8. `docs/GAME_DESIGN.md`, and one line in the tutorial or a level hint if the player needs
   to be told.

## Add a level

1. `packages/content/levels.blood`: raise `LEVEL_COUNT`, add a `LevelSpec` to `LEVELS`
   (up to three goals, up to two rewards), a title and a hint.
2. `packages/sim/levels_tests.blood` plays a complete solution and replays its journal.
   Extend `solution()` with the commands that finish the new level, and update the tick it
   ends on. This test is what proves the game can be finished; a level without a played
   solution is not done.
3. Saves store the level index. A save that was in free play when the game had fewer
   levels holds the index of the new level and continues with it. No migration is needed.
4. `docs/GAME_DESIGN.md`: the level table.

## Add a language

1. `packages/content/lang.blood`: add the variant to `Lang`, to `LANGS`, and to `code`
   and `own_name`. Give `pick` one more parameter and one more arm.
2. `blood check --all-errors` now lists every text in the game. Translate each.
3. The site builder makes one page per entry of `LANGS`, and the menu one button; nothing
   to do there.
4. `packages/browser/game_suite.blood` (`test_french`) shows how to check a language in
   the browser: labels must fit their buttons.

## Add a save format version

The rule is in [ADR 5](adr/0005-save-format.md): every version ever shipped must load.

1. `packages/persistence/save.blood`: add `SaveV<N>` next to the others, raise `VERSION`,
   and write a migration function from the previous struct to the new one, named for what
   it changes (`migrate_item_lists`; the linter refuses names that end in a version). `decode` chains
   migrations, so a version 1 save goes 1 → 2 → ... → N.
2. Make `encode` write the new struct.
3. `packages/persistence/save_tests.blood`: add a golden save for the new version (a real
   game written by the new encoder) and keep every older golden save. Test that each older
   golden save loads as the same world as the newest one and that saving it again writes
   the newest golden text exactly.
4. Add the version to the table in ADR 5.

Never edit an existing golden save, and never change what an old `SaveV<k>` struct or
migration does: they describe bytes that exist on players' phones.

## Add a browser check

The suites are in `packages/browser/game_suite.blood` and `proto_suite.blood`. A check is
JavaScript evaluated in the page through `Browser.eval`, `text`, `number` or `holds`, then
`Report.check(condition, "what was checked")`. Use `wait_for` on a condition, never a fixed
sleep, and real touch events (`tap`, `drag`, `pinch`) rather than calling into the page.
Run it with `blood run factory.tools.main -- browser --base /blood-factory`; screenshots
land in `target/`. The page is drawn at one device pixel per CSS pixel, which is enough to
test with and much faster on a software renderer; set `VIEW_SCALE=3` in the environment
for screenshots at a phone's scale.

For a change to the look, take reference pictures before and after:
`VIEW_SCALE=3 blood run factory.tools.main -- shots --base /blood-factory` builds a small
working factory on real deposits and writes `target/shot-near.jpg` and
`target/shot-far.jpg`. Copy the pairs worth keeping to `docs/shots/`.

This runs in Chromium at an iPhone-sized viewport. It is not Safari. Anything that depends
on WebKit has to be checked by hand on a phone, and only someone who did that may say so.

## Updating Blood and blood-web

Blood is pre-alpha and the two are pinned together ([ADR 1](adr/0001-toolchain-pins.md)).
Update both in one pull request that does nothing else.

1. Pick the Blood release and the blood-web commit that targets it (blood-web's
   `workspace.blood` names its toolchain).
2. Blood version and archive checksum:
   - `workspace.blood` (`toolchain`),
   - `.github/actions/setup-blood/action.yml` (`version` and `sha256` of the Linux x86-64
     archive; take the checksum from the release's published checksums, not from a
     download you made yourself),
   - `README.md` (requirements and install command) and ADR 1.
3. blood-web commit: the `rev` in every `package.blood` that depends on `web`
   (`app`, `proto`, `render`, `ui`, `site`).
4. The vendored WebGL2 adapter: copy `js/blood-gpu.min.js` from that blood-web commit to
   `vendor/blood-web/`, and put its SHA-256 in `packages/tools/tools.blood`
   (`GPU_ADAPTER_SHA256`) and `vendor/blood-web/README.md`. The build refuses a mismatch.
5. `blood pkg lock`, then `blood check --all-errors`. Read `blood guide upgrading` and the
   release notes for renamed APIs; `blood show NAME` shows what the installed version
   really has (the repository's `main` is ahead of any release).
6. `blood run factory.tools.main -- verify --base /blood-factory`, then
   `blood run factory.tools.main -- bench` and compare with `docs/PERFORMANCE.md`: record
   the new numbers if they moved.
7. Update `docs/BLOOD_NOTES.md`: remove notes the new version fixed, add what it broke.
   Each note keeps a minimal reproduction so it can be checked again next time.
