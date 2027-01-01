# Architecture

## Modules

Each module is a Blood package under `packages/`. Dependencies point one way only, from the
top of this diagram to the bottom; the compiler enforces it because a package can only name
what its `package.blood` lists.

```mermaid
graph TD
    app["app — island: assembles everything, owns effects"]
    ui["ui — HUD, gestures, input intents"]
    render["render — WebGL2 frames from world state"]
    persistence["persistence — save format, versions, migrations"]
    sim["sim — deterministic simulation, commands, undo"]
    content["content — items, recipes, buildings, levels"]
    web["blood-web (pkg/web)"]

    app --> ui
    app --> render
    app --> persistence
    ui --> sim
    ui --> web
    render --> sim
    render --> web
    persistence --> sim
    sim --> content
    ui --> content
    render --> content
    app --> web
```

| Package | State | Capabilities | Role |
| --- | --- | --- | --- |
| `content` | merged | none | Typed constant tables. No behaviour beyond lookups. |
| `sim` | merged | none | Pure simulation. No DOM, clock, storage or ambient randomness. Testable natively. |
| `persistence` | merged (format version 5) | none | Serialises a game to versioned JSON text and back, migrating older versions (ADR 5). |
| `render` | merged | none | Camera, a sprite atlas painted in code, and frames as `web.GpuBuffer` commands. |
| `ui` | merged | none | The gesture recogniser, the editing tools it drives, and the HUD. |
| `app` | merged | none | The game island: frame loop, effects (clock, storage, randomness), autosave. |
| `proto` | merged | none | Rendering prototype kept as a stress test (ADR 2). |
| `site` | merged | `Fs`, `Stdio`, `Env` | Native program that assembles the static site. |
| `tools` | merged | `Process`, `Fs`, `Stdio`, `Env`, `Clock` | Native program: build and timed verification. |
| `browser` | merged | `Process`, `Fs`, `Stdio`, `Env`, `Clock`, `Net`, `Random`, `Scheduler` | Native program: serves a built site and tests it in headless Chromium (ADR 3). |

`caps: []` means the compiler refuses any attempt by that package to reach files, network,
clock, randomness or processes. Everything that ships to the browser has no capabilities.

## Simulation

See [ADR 4](adr/0004-simulation-model.md). In short:

- **Fixed step.** 20 ticks per second of game time; the renderer interpolates between ticks.
- **Integers only.** No floating point anywhere in `sim`, so results are identical on every
  platform.
- **Seeded.** All randomness comes from one SplitMix64 stream seeded by the map seed.
- **Configurable map.** Width and height are fields of `MapConfig` (16 to 1024 per side,
  64 x 64 by default). Nothing in `sim` assumes a size.
- **Commands.** Player actions are values applied to the world; each returns its inverse.
  `History` groups them per gesture for undo and journals them with their tick; `replay`
  applies a journal to a starting world and reproduces the session exactly.

## The island and its effects

`packages/app` is the only package that talks to blood-web's runtime. It is one
`web.App<State, Msg, ()>`: blood-web calls `on(state, msg, cmds)` for every event, and the
island answers with commands (a WebGL command buffer, a storage write).

The module has no imports, so it cannot read a clock or draw a random number; blood-web
hands it the time of each frame and one random seed at mount. Those values are wrapped in
Blood **services**, so that code which needs them says so in its signature and tests can
substitute their own:

| Service | Layer in the browser | Layer in tests | Used for |
| --- | --- | --- | --- |
| `Clock` | `Clock.Frame(now)`: the time of the frame being handled | the same, with a chosen time | autosave cadence, the FPS meter |
| `Random` | `Random.Fixed(seed)` with the host's seed | `Random.Fixed(n)` | the seed of a new game |
| `Storage` | `Storage.Outbox()`: collects writes, which the island turns into `localStorage` commands | the same; tests read the log through `StorageLog` | the automatic save |

`on` itself is stored by blood-web as a plain function value, which cannot declare `needs`;
it therefore `provide`s the layers around the code that uses them.

**Saving.** `Saving` decides when the game is written (`packages/app/saving.blood`):

- nothing is written until the stored save has been read, so a fresh game can never
  overwrite the player's factory while it is loading;
- a player edit is written with the next frame, production every 5 seconds of real time,
  and everything at once when the page is hidden (a hidden tab may be discarded);
- a stored save that cannot be read is copied to a second key before the new game can
  overwrite it, and the player is told why it was refused.

Reading is asynchronous: the island asks for the key on mount and the text arrives later as
a message.

**Debug overlay.** The island cannot time itself (no clock in the module), so the overlay's
frame and tick times are estimates built from two host clocks: the time the frame started
and the wall time read by a `Cmds.clock` command that runs right after the island's other
commands for that frame (so "frame" includes handing the WebGL commands to the browser).
The smallest difference seen is taken as the offset between the clocks, what exceeds it as
work, and a tick's cost as the difference between frames that ran ticks and frames that ran
none (`packages/app/meter.blood`). The wall clock has millisecond steps, so the numbers are
averages over 30 frames and marked with `~`. Exact tick costs are in `PERFORMANCE.md`.

**Pacing.** `Pace` turns frame time into whole ticks (20 per second times the speed), keeps
the remainder, and caps a frame at 8 ticks: a tab that slept drops its backlog instead of
freezing to catch up. The remainder, as a fraction of a tick, is what the renderer uses to
draw items between ticks. The simulation never sees real time.

## Input

Pointer events go through two pure state machines in `packages/ui`, so the whole path from
a finger to a command is tested natively:

1. **`Gestures`** turns pointer events (down, move, up, cancel, each with a pointer id) into
   gestures. One finger lifted in place is a tap; one finger moved more than 10 px is a drag;
   two fingers pan with their midpoint and pinch with their spread. A second finger cancels
   a drag, and all fingers must lift before a new tap or drag can start.
2. **`Editor`** applies a gesture with the tool in hand. It moves the camera, or edits the
   world through `History` so every edit can be undone. A conveyor drag is filled in tile by
   tile however fast the finger moves, is previewed as ghosts, and is committed as one
   undoable action when the finger lifts.

| Tool | Tap | One-finger drag |
| --- | --- | --- |
| Inspect | select the building under the finger | move the camera |
| Build (conveyor) | place, or turn the conveyor under the finger | trace a line of conveyors |
| Build (other kinds) | place, or turn a building of the same kind | move the camera |
| Erase | remove | remove everything crossed |

With any tool, two fingers pan and pinch.

**From the page to the editor.** The canvas has four handlers (pointer down, move, up,
cancel); the island captures each pointer on its way down so a finger that slides over the
HUD keeps drawing. blood-web finds the handler of a DOM event by re-running `draw`, so
`draw` stays small, and the island asks for a real redraw only when something the HUD shows
may have changed: after a tap, at the end of a drag, on a button press, and otherwise four
times a second.

**The camera has momentum.** `Glide` (`packages/app/glide.blood`) watches how fast the
camera is moved while the screen is touched and, once the last finger lifts, carries it
on at that speed, slowing it by two thirds every 320 ms. A new touch, a pinch, the edge of
the map or anything else that moves the camera ends the glide. It is a pure function of
the camera, the frame's duration and whether the screen is touched, so it is tested
without a browser.

**Time away** is `packages/app/away.blood`: what is known about the absence (the note
in storage, the clock now, whether a game was saved), `settle` once all three have
arrived, `catch_up` a few hundred ticks a frame, `report` for the card. The wall clock
comes from the host as a message like everything else.

**The HUD is DOM.** `packages/ui/hud.blood` draws it as blood-web views with its own message
type (`Press`), which the island lifts into its own with `View.scope`.

## Languages

See [ADR 8](adr/0008-languages.md). `factory.content.Lang` is `En` or `Fr`, and every text
is written in both where it is used (`lang.pick("Undo", "Annuler")`), so none can be
missing. The island starts in the language of its page (`/` or `/fr/`), and a choice made
in the menu is stored and wins from then on. `sim` has no text at all.

## Sound

See [ADR 9](adr/0009-sound.md). `packages/app/sound.blood` synthesises six short effects
as raw samples and sends them through blood-web's audio adapter the first time a touch
causes a sound. `on` decides which effect a message calls for: the one its handler asked
for (a refusal, an undo, a completed level), else the sound of what it did (built, removed,
pressed).

## Rendering

A frame is a `web.GpuBuffer`: a list of WebGL2 commands that blood-web's adapter replays.
`render` only builds those bytes, so it has no capabilities and its tests run natively.

- **Two draws per frame.** The ground is one full-screen triangle whose fragment shader
  finds the tile under each pixel and draws the map area and the grid. Everything else is one
  instanced draw of textured quads: deposits, then buildings, then the items on them, then
  overlays, written back to front.
- **One atlas, painted in code.** `paint_atlas` fills a 512 x 512 texture of 46 sprites
  (64 pixels each) from coverage functions (discs, rounded rectangles, chevrons, gears). No
  image files exist. Painting takes about 9 ms natively, once at start-up and after a lost
  WebGL context (`blood bench packages/render`).
- **Only what is on screen.** `collect` walks the tiles of the camera's visible rectangle,
  so the cost of a frame depends on the view, not on the map.
- **Smooth between ticks.** The app passes how far the current tick has advanced; an item
  on a conveyor is drawn that much further along, entering by the side it came from.
- **Instance format.** Eight floats per sprite: x, y, size, angle, atlas cell, opacity,
  how far the picture has slid along itself (a running belt), and whether it is bent
  round a corner of its cell (a belt that turns).
- **Relief.** A second atlas holds a normal and a shininess for every pixel of the first
  (`paint_normals`, from the height maps in `relief.blood`). The sprite shader lights
  each pixel by its normal, turned with the sprite. Both atlases exist at three sizes;
  `atlas_level` picks one per frame from the zoom.
- **Lamps.** `lamps` turns working furnaces and assemblers into at most eight point
  lights per frame; both shaders receive them as uniform arrays and light the land and
  the sprites' normals with them.
- **Post-processing** (fine setting only). Scene into a texture; light sources alone
  into a quarter-size texture, blurred in two passes; then one pass onto the screen
  that adds the glare, applies a film curve and grades. The targets are made again when
  the canvas changes size.
- **Deposits** are drawn by the ground shader, not as sprites. `ore_pixels` turns the
  map's ores into an image of one pixel per tile; the renderer sends it once per map
  (it remembers the map's seed and size) and again after a lost context.
- **The look** is ADR 10: land painted by the ground shader from noise, sprites shaded as
  lit from the viewer, a separate shadow sprite under each building, and motion (belts,
  cogs, fire, smoke) computed from game time in `collect`.

## How the simulation is tested

| Layer | What it shows | Where |
| --- | --- | --- |
| Unit tests | each building and each command does what `GAME_DESIGN.md` says | `packages/sim/*_tests.blood` |
| Property tests | for random maps, commands, undo and ticks: nothing traps, items are conserved, rejected commands change nothing, replay equals the live session. 8 seeds in `blood test`, 200 in `verify` | same files, tests that take `(seed, mut random: std.Tape)` |
| Model checking | for **every** reachable state of a small factory, not a sample | `packages/sim/model_tests.blood` |

The two models wrap the real simulation: a model state is the smallest description of a
tiny factory, and a step rebuilds that factory, runs the real `World.step` and reads the
state back. Blood's `verify` package then walks the whole state space.

| Model | States | Proved for all of them |
| --- | ---: | --- |
| Three conveyors into a storage that comes and goes, fed two item kinds alternately | 508 | no item lost or duplicated; items arrive in the order they were fed; no item passes the end of its tile; with the storage present the line always empties |
| A conveyor into a splitter whose three outputs come and go | 1 140 | no item lost or duplicated; an item never waits while an output is free; while the outputs stay the same, none is served twice ahead of another |

The models were checked against deliberately broken simulations: a splitter whose rotation
sticks, a conveyor that accepts a second item, and a hand-over that leaves the item behind
are each reported with a shortest counter-example (18, 12 and 1 steps). The exact state
counts are asserted, so a change to the simulation that changes the state space is noticed.

## Performance

The browser module has no clock (`docs/BLOOD_NOTES.md`), so code cannot time itself there.
Tick cost is measured from outside: natively with `blood bench`, and for the WebAssembly
build by calling the module's exported benchmark entry from a host that has a clock.
Measurements and budgets are in [PERFORMANCE.md](PERFORMANCE.md).
