# Changelog

All notable changes to this project are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The game has no releases yet;
`main` is deployed continuously.

## Unreleased

### Added

- "Build more" on a selected building takes another of it in hand, facing the same way.
  A map of the day: the same for every player, a new one each day.
- Ranks: everything made is worth experience; eleven ranks from Apprentice to Legend,
  with a bar under the objective.
- Time away: a saved factory is owed the time the page was closed, up to half an hour,
  and greets the player with what it made meanwhile.
- Machine tiers: foundry and smelter (furnaces twice and four times as fast), factory
  and complex (assemblers), excavator (miner), turbo conveyor. Building a tier over a
  machine of its family replaces it in place, keeping its facing and recipe.
- Milestones: fourteen marks on what the factory has made and built, announced when
  passed and listed in the menu.
- Nine items and recipes (pipe, cable, lens, laser, generator, antenna, habitat,
  station, probe) and five levels, 21 to 25. Save format version 5.
- Two buildings: the sorter, which sends a chosen item straight on and the rest out of
  its sides, and the drill, a miner twice as fast.
- A graphics setting in the menu: low turns off the relief lighting and draws the map
  at a lower resolution.
- Progress: a new game offers four buildings; the others and every recipe are unlocked
  level by level. The build bar shows what is locked, the objective what comes next and
  the level card what was just earned.
- Ten more levels, 11 to 20: glass, concrete, processors, sulfur, solar panels, engines
  and hulls, rocket stages, satellites, a first launch and a space programme.
- Two ores (sand, sulfur), fourteen items and twelve recipes: glass, concrete,
  processors, batteries, solar panels, fuel, engines, hulls, boosters, capsules,
  satellites and rockets. Save format version 4; older saves are migrated.
- Workspace pinned to Blood 0.0.29 and blood-web `98c9d05`.
- Go/no-go prototype at `/proto/`: 1 000 to 50 000 animated WebGL2 sprites, pan and pinch,
  FPS counter, sprite count saved to `localStorage`.
- Static site builder with GitHub Pages sub-path support.
- CI (check, lint, test, build, headless browser test) and GitHub Pages deployment.
- `packages/tools`: build and timed verification written in Blood; CI runs it as one step.
- `packages/content`: items, recipes, building costs, levels and balance constants as typed
  tables, documented in `docs/GAME_DESIGN.md`.
- `packages/sim` (first part): grid geometry, seeded map generation for any map size from
  16 to 1024 tiles per side, and the world state. ADR 4 and `docs/ARCHITECTURE.md`.
- `packages/sim`: the four player commands with typed rejections; every command returns its
  inverse. Conveyors take from one side only.
- `packages/sim`: the tick. Miners, conveyors, splitters, mergers, furnaces, assemblers and
  storage run in three order-independent phases; levels complete and pay their reward;
  per-minute delivery rates. Factories can be built from text layouts for tests.
- `packages/bench` and `tools/wasm-bench.ts`: tick benchmarks, native and in WebAssembly.
  `verify` fails when a tick at 10 000 objects exceeds 8 ms.
- `packages/sim`: `World.snapshot` and a validating `World.restore`.
- `packages/persistence`: save format version 1, JSON text with validated decoding (ADR 5).
- `packages/render`: camera, a sprite atlas painted in code, and frames built as WebGL2
  command buffers.
- `packages/app`: the game island. It draws the map of a new game and runs the simulation
  at a fixed step; it is now the site's home page, with the prototype still at `/proto/`.
- `packages/ui`: gesture recogniser (tap, drag, two-finger pan, pinch) and the editor that
  turns gestures into undoable edits, with conveyor tracing.
- The game is playable by touch: a build bar (select, erase, turn, undo, seven buildings),
  tap to place, drag to trace conveyors, two fingers to pan and zoom, and a notice when an
  edit is refused.
- HUD: the current objective with its progress, the stock with delivery rates per minute,
  pause, speed x1/x2/x4, and a panel for the selected building (recipe, remove).
- The game saves itself: edits at once, production every five seconds, everything when the
  page is hidden. A reload continues where you left.
- Menu: the save as text to copy, a box to paste a save into, and new game.
- A four-card tutorial for new players, also in the menu, and a debug overlay with the frame
  rate, the frame time, an estimate of the tick time, and building and sprite counts.
- Save format version 2: the save remembers where you were looking and the game speed.
  Version 1 saves are migrated when loaded.
- A test plays a complete solution of the five levels and replays it exactly.
- `verify` runs every property test with 200 seeds.
- Model checking of the conveyor (508 states) and the splitter (1 140 states) against the
  real simulation.
- `packages/sim`: undo of grouped player actions and a journal that replays a session
  exactly.
- `docs/PERFORMANCE.md`: measured install, build, test and CI times, and what was optimised.

### Changed

- Machines have fittings: a pipe, a grille, seams, a status lamp, warning stripes, a flue
  on the furnace, an arm on the assembler. Placing sends out a shock ring; each ore
  mined comes out with a flash and chips.
- Standing water in the hollows mirrors the sky and the lamps; the air round a lamp is
  lit, in slow shafts.
- Surfaces are lit by what they are made of (roughness and metalness per pixel): metal
  shows the sky, smooth things glint, and a cold rim light catches edges.
- A more natural land: relief from four sizes of detail down to grit, grass in the
  hollows, rough earth, ridged rock with veins of ore, and foliage and boulders made of
  small things instead of drawn shapes. Duller, earthier colours.
- Scenery: trees, leafy bushes and mossy boulders, with relief and shade; what grows
  sways in the wind.
- The land is reworked: tufts of grass with flowers, cracked dry earth with half-sunk
  stones, relief lit by the fixed light and by the lamps. Two ores that touch meet
  along a curve.
- Post-processing: bloom round light sources, a film tone curve, and a grade that is
  cold in the shadows and warm in the lights.
- Dynamic lights: working furnaces and assemblers light the land and the machines beside
  them.
- Relief: sprites are lit by normals made from height maps, with a glint on metal. The
  atlases are kept at three sizes and the one that suits the zoom is used.
- Materials for the rest: worn casings on the miner and the assembler, crates of veined
  planks bound with iron, chipped paint on the splitter and the merger, brushed brass
  and plates, ore as faceted lumps.
- Materials, step 1: the furnace is worn cast iron with a firebrick mouth and soot; the
  conveyors have ribbed rubber, rusted steel rails and flaked markings.
- The ground is land: grass and earth with relief. Deposits are outcrops of rock strewn
  with lumps of ore, drawn as part of the ground instead of one picture per tile.
- Sprites are painted at twice the resolution; machines have bevelled casings; deposits
  are continuous rocky outcrops.
- Feedback: the objective's count jumps and its bar glows on every delivery, stock
  counts blink when they change, a refusal shakes. Machines cast a contact shadow;
  assemblers light the ground and throw sparks, miners raise dust, storages flash as
  they take an item.
- Assemblers and dispensers wear a badge of the item they are set to. The card of a
  completed level lands with turning rays of light behind it.
- Cloud shadows drift over the map; shrubs and stones dot the bare ground; the turning
  cog of miners and assemblers is a proper toothed wheel.
- The camera has inertia: the map glides on after a push, slows down, and stops under a
  finger or at the edge of the map.
- Conveyors that turn are drawn as curves, and items follow the curve.
- Buildings pop into place with a puff of dust, and leave dust when removed.
- A title screen over the running game, with Play or Continue and the languages. Panels
  and buttons have highlights and shadows.
- New look, second part: conveyors run, drills and cogs turn, furnaces glow, flicker and
  smoke. Everything stops when the game is paused.
- New look, first part: the ground is soil and moss painted by a shader, buildings cast
  shadows, machines have casings, lids and bolts, belts have steel rails, items are shaded.
- The tutorial cards are illustrated, an assembler's recipe is shown in pictures, the
  stock stays on one line that scrolls sideways, and Remove is a small button next to the
  selected building's name.
- A completed level is announced by a card with its reward and the next level. The
  objective folds its hint away when tapped. The tools have pictures, and the arrow of
  the Turn button points the way new buildings will face. Buttons react to a press, and
  panels blur the map behind them.
- The HUD has pictures: buildings in the build bar, items in the stock, the objective, the
  recipes and the figures. A building in hand shows its exact cost and what it does before
  it is placed; buildings the stock cannot pay for are dimmed; goals have progress bars.
- README and roadmap describe the second half of the game and list what is still
  unverified on a real phone.
- The menu shows the figures of the game so far: game time, buildings, and what was made
  of each item.
- New building: the express conveyor, more than twice as fast, paid for with steel. Dragging
  it over conveyors upgrades them; a conveyor that cannot be paid for is left in place.
- The game can be added to a phone's home screen: it has an icon, painted by the game's
  own drawing code, and a web manifest, and opens full screen from there.
- A new game can be started on a map of 48, 64, 96 or 128 tiles per side, and opens on a
  view of all its starting deposits.
- Sound effects for building, removing, undoing, refusals, button presses and completed
  levels, synthesised in the game (no audio files), with an on/off switch in the menu.
- Stopped buildings show why: a mark on the map (waiting, or blocked) and, when selected, a
  sentence with what the building holds and its recipe.
- Five more levels: bricks, steel, motors, frames and modules, robots. Level 5 now has a
  reward.
- New building: the dispenser puts items from the stock onto a belt, so a factory can be
  built in separate parts that share the stock. The build bar now scrolls sideways.
- Stone deposits, and seven new items: brick, steel, motor, frame, module and robot, with
  their six recipes. The map keeps the deposits every seed already had.
- Save format version 3 (longer per-item lists); versions 1 and 2 are migrated when loaded.
- The game speaks French as well as English: `/fr/` opens in French, and the menu switches
  language at any time and remembers the choice.
- The browser test reports which files the game page downloads and their size.
- Documentation completed: `docs/CONTRIBUTING.md`, ADR 6 (browser floor) and ADR 7 (WebGL
  world, DOM interface), the game's site weight and today's verification timings in
  `docs/PERFORMANCE.md`, and a "Not done" list in `docs/ROADMAP.md`.
- The headless browser test is written in Blood (`packages/browser`) instead of TypeScript
  for Bun. Bun is now only used to time the tick benchmark module.
- Sprites are painted at 64 pixels instead of 32, so they stay sharp when zoomed in on a
  high-density screen. Notices are no longer outlined in the warning colour.

### Fixed

- The box a save is pasted into uses 16px text: iOS Safari zooms the page when a field
  with smaller text takes focus.

- Map generation: on maps smaller than 32 tiles per side two starting deposits could
  overlap, leaving one with fewer than 8 tiles. Found by running the property test with
  300 seeds.
- Assemblers pushed their input items out of their front when those items are the output
  of another assembler recipe (a circuit assembler passed its wire straight through). Found
  by the test that plays the five levels.
