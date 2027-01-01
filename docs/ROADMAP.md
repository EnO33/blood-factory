# Roadmap

State of the project, kept current so a new session can pick up from here.
Order of work: prototype, CI, sim, content, render, controls, UI, save, levels, performance,
documentation.

**The game is complete from start to finish** (2027-01-01): ten levels that a test plays
through, English and French, sound, nine buildings, fifteen items; CI is green, the site
is online and deployed from `main`, and the documents below are written. What has not been done is listed under "Not done" so nobody has to
discover it.

## Done

- [x] Toolchain pinned (Blood 0.0.29, blood-web `98c9d05`) — ADR 1
- [x] Go/no-go prototype: WebGL2 sprites, touch, FPS, storage — ADR 2 (go).
      Real device: 60 FPS at 10 000 and at 50 000 sprites in Safari on an iPhone 18 Pro Max.
      Render benchmarking is closed.
- [x] CI: check, lint, test, build, headless browser test
- [x] GitHub Pages deployment with sub-path support, gated on main's CI
- [x] Build and CI timings measured and the slowest parts optimised — `PERFORMANCE.md`

- [x] `content`: typed items, recipes, buildings, levels — `GAME_DESIGN.md`

- [x] `sim` (1/4): geometry, seeded map generation with configurable size, world — ADR 4

- [x] `sim` (2/4): commands (place, remove, turn, set recipe) with typed rejections and
      inverses; conservation law

- [x] `sim` (3/4): ticks (miners, conveyors, splitters, mergers, machines, storage), levels,
      delivery rates; text layouts and the stress scenario

- [x] Tick benchmark at 1k, 10k and 50k objects, native and WASM; the 8 ms budget is
      enforced in CI (measured: 0.23 ms at 10k in WASM) — `PERFORMANCE.md`

- [x] `sim`: undo history (grouped, 64 deep) and journal with exact replay

- [x] `sim` (4/4): property tests (conservation, replay) and model checking of the conveyor
      and the splitter — `ARCHITECTURE.md`, "How the simulation is tested"

- [x] `sim`: snapshot and validated restore (what a save file holds)

- [x] `persistence`: save format version 1 (JSON), validated decoding, golden save — ADR 5

- [x] The five levels are finishable: a test plays a full solution and replays its journal
      (finishes on tick 6 600) — `GAME_DESIGN.md`

- [x] `render`: camera, code-painted atlas, frame builder with culling and interpolation

- [x] `app` (1/n): the game island draws the map and runs ticks; it is the site's home page

- [x] `ui` (1/2): gesture recogniser and editor (tools, conveyor tracing, selection)

- [x] `app` (2/n): touch input wired to the editor, build bar, undo, notices. **The game is
      playable**: buildings can be placed, traced, turned, erased and undone by touch

- [x] `app` (3/n): HUD read-outs (objective with progress, stock, rates per minute), pause,
      speed x1/x2/x4, selection panel (recipe, remove), level-complete notice

- [x] `app` (4/n): automatic save to `localStorage` and restore on load

- [x] `app` (5/n): menu with the save as text (copy), import by pasting, and new game

- [x] `app` (6/6): tutorial (four cards for a new player, and from the menu) and debug
      overlay (FPS, frame time, estimated tick time, buildings, sprites)

- [x] `persistence`: save format version 2 (adds the camera and the speed) with the
      migration from version 1 and golden saves of both versions

- [x] Tooling: the headless browser test is a Blood program (`packages/browser`); Bun is
      only used to time the benchmark module — ADR 3

- [x] Browser floor decided: WebAssembly SIMD stays on, Safari 16.4 or later — ADR 6

- [x] Sprites painted at 64 pixels; ADR 7 records why the world is WebGL and the HUD is DOM

- [x] Performance budgets measured and recorded: tick (met, enforced in CI), site weight
      (339 KB, 136 KB compressed), verify and CI timings — `PERFORMANCE.md`

- [x] Documentation complete: README, ARCHITECTURE, GAME_DESIGN, CONTRIBUTING, BLOOD_NOTES,
      PERFORMANCE, seven ADRs, CHANGELOG

- [x] French: every text in English and French, a page per language (`/fr/`), language
      buttons in the menu, the choice remembered — ADR 8

- [x] Stone, brick, steel, motor, frame, module and robot; save format version 3

- [x] Dispenser (stock to belt), scrolling build bar, layouts as command plans

- [x] Levels 6 to 10 (bricks, steel, motors, frames and modules, robots); the played
      solution now covers all ten and ends on tick 12 810

- [x] Status marks on stopped buildings and details in the selection panel

- [x] Sound effects, synthesised, through blood-web's audio adapter — ADR 9

- [x] Map size chosen for a new game (48 to 128); a new game opens on its starting area

- [x] Home-screen install: icons painted in code and encoded by Blood's `image` package,
      web manifest, full-screen metas

- [x] Express conveyor (10 tiles per second, costs steel), upgrade by dragging

- [x] Figures of the game in the menu; measurements taken again after the game doubled
      (tick 0.29 ms at 10 000 objects, page 396 KB, 158 KB compressed)

- [x] Interface: icons from the sprite sheet throughout the HUD, progress bars, the
      building in hand described before it is placed, unaffordable buildings dimmed

- [x] Interface: level-complete card, folding objective, pictures on the tools, press
      feedback and blurred panels

- [x] Interface: illustrated tutorial, recipes in pictures, one-line scrolling stock; page
      weight measured again (456 KB, 208 KB compressed)

- [x] Art direction (ADR 10), part 1: procedural terrain, cast shadows, shaded sprites

- [x] Art direction, part 2: running belts, turning cogs, fire glow and smoke, all from
      game time

- [x] Art direction, part 3: title screen over the running game; depth on panels and
      buttons

- [x] Art direction, part 4: buildings pop into place with dust; the cost of the new look
      recorded in `PERFORMANCE.md` (what was measured and what was not)

- [x] Conveyor turns drawn as curves (bent in the shader), items following them

- [x] Camera inertia

- [x] Ambient life: drifting cloud shadows, shrubs and stones on bare ground

- [x] Content: sand and sulfur, glass to rockets (14 items, 12 recipes), save format 4

- [x] Levels 11 to 20 (the space programme), proven finishable on top of the recorded
      solution

- [x] Progress by unlocks: buildings and recipes earned level by level

- [x] Feedback and light: delivery jumps in the HUD, contact shadows, work lights, sparks,
      dust, storage flash

- [x] Textures: 128-pixel atlas cells, bevelled casings, deposits as outcrops

- [x] Land and deposits painted by the ground shader (grass, earth, relief, outcrops)

- [x] Materials in the atlas, step 1 of 4: furnace and conveyors (see ADR 10 for the plan)

- [x] Relief, step 2 of 4: normals from height maps, three sizes of atlas chosen by zoom

- [x] Graphics setting: high or low, stored

- [x] Dynamic lights, step 3 of 4: furnaces and assemblers light land and machines

- [x] Post-processing, step 4 of 4: glare of the light sources, film curve, grade

- [x] Land reworked: tufts, cracked earth, stones, lit relief, curved borders between ores

- [x] Scenery reworked: trees, bushes, boulders, with relief, shade and sway

- [x] Land and scenery made less cartoonish: a height field with grit, veined rock, leafy
      crowns

- [x] Sorter and drill

- [x] The station: nine items, nine recipes, levels 21 to 25, save format 5

- [x] Milestones

- [x] Three tiers of miners, furnaces, assemblers and conveyors, upgraded in place

- [x] Progress while away, capped at half an hour

- [x] Ranks

- [x] Build more from a selection; map of the day

- [x] Roughness and metalness per pixel, sky on metal, rim light

- [x] Puddles that mirror the sky; lit haze round the lamps

- [x] Fittings on the machines; shock ring on placement; a blow at each ore mined

## Not done

- **The atlas takes 301 ms to paint natively**, at every opening of the page
  (`PERFORMANCE.md`). Painting each casing once for both its pictures would halve the
  machines' share.

- **The shimmer when zoomed out and the time the page takes to open** have not been
  reported from a device. The frame rate has: 60 FPS on the highest setting on the
  owner's iPhone (`PERFORMANCE.md`).

Things a reader might assume were done and were not:

- **No test on a real iPhone by the author.** The owner measured the rendering prototype
  on an iPhone 18 Pro Max (ADR 2). The game itself has only run in headless Chromium at an
  iPhone-sized viewport, which is not Safari. Safe areas, the on-screen keyboard over the
  import box, copy to the clipboard, and a save surviving Safari discarding the tab are
  written to the specification but unverified on a device.
- **The new look's cost on a phone is unmeasured** (ADR 10): the ground shader works on
  every pixel of every frame, and only a software renderer has run it.
- **Frame rate of the game on a phone** is unmeasured; the debug overlay is there to read
  it (`PERFORMANCE.md`, "Frame rate of the game").
- **Sound is unverified on a phone.** It raises no error in headless Chromium; whether
  iOS Safari lets it play is for the owner to hear (ADR 9). There is no music.
- **Adding the game to the home screen is unverified on a phone**: the icon and the
  manifest are tested in Chromium; how iOS shows them, and the full-screen mode, are not.
- **The levels have been played by a test, not by a person.** For the first ten the solution is real
  (commands, deposits, costs); for levels 11 to 20 the test places its plants without
  paying or looking for deposits (see `GAME_DESIGN.md`). Whether the hints are enough and
  the pace is right is for a player to say.
- **`/` opens in English** whatever the phone's language; French is at `/fr/` or one tap
  in the menu away (ADR 8).
- **A dispenser cannot give out ore, stone or coal**, only what a recipe makes.
- **Portrait only by design.** Landscape works because the layout is fluid, but nothing
  was tuned for it.
- **Undo history is not saved.** A reload keeps the factory and forgets the 64 undo steps.
- **The overlay's tick time is an estimate** with millisecond clock steps; for a small
  factory it reads `~0.00 ms`. Exact tick costs come from the benchmark.
- **Browsers without WebAssembly SIMD** (Safari before 16.4) cannot run the game (ADR 6).

## Ideas for later

Not promised, roughly in order of value:

- A filter that sends one kind of item one way and the rest another, and a crossing that
  lets two belts pass through each other: the two logistics pieces still missing.
- Unlocking buildings level by level, so the build bar grows with the game.
- Several save slots.
- Music (effects exist; ADR 9).
- A third language: ADR 8 says what it costs.
- A `--opt 3` build if large factories ever make the tick matter (1.8x faster, 40% larger).

## How to resume

1. Install the pinned toolchain (README).
2. `blood run factory.tools.main -- verify --base /blood-factory` must pass on `main`
   (check, lint, test, build, browser test).
3. Nothing above is unchecked: pick from "Not done" or "Ideas for later", or whatever the
   owner reports from a real phone. One feature branch and one small pull request per
   item; update this file, `CHANGELOG.md` and the affected docs in the same pull request
   (`CONTRIBUTING.md`).
