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
| `sim` | merged: map, world, commands, ticks, undo and replay; model checking next | none | Pure simulation. No DOM, clock, storage or ambient randomness. Testable natively. |
| `persistence` | planned | none | Serialises a world to versioned text and back, with migrations. |
| `render` | planned | none | Turns world state and a camera into `web.GpuBuffer` frames. |
| `ui` | planned | none | HUD views and the gesture recogniser that turns pointer events into intents. |
| `app` | planned | none | The game island: frame loop, effects (clock, storage, randomness), autosave. |
| `proto` | merged | none | Rendering prototype kept as a stress test (ADR 2). |
| `site` | merged | `Fs`, `Stdio`, `Env` | Native program that assembles the static site. |
| `tools` | merged | `Process`, `Fs`, `Stdio`, `Env`, `Clock` | Native program: build and timed verification. |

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

## Performance

The browser module has no clock (`docs/BLOOD_NOTES.md`), so code cannot time itself there.
Tick cost is measured from outside: natively with `blood bench`, and for the WebAssembly
build by calling the module's exported benchmark entry from a host that has a clock.
Measurements and budgets are in [PERFORMANCE.md](PERFORMANCE.md).
