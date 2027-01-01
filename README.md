# Blood Factory

A small factory game for iPhone Safari (touch, portrait), written entirely in
[Blood](https://github.com/anomalyco/blood) with [blood-web](https://github.com/anomalyco/blood-web).
Mine ore, move it on conveyors, smelt and assemble it, and meet ten production goals, from
iron plates to robots.

It is also a serious trial of Blood (pre-alpha): what worked and what did not is recorded in
[docs/BLOOD_NOTES.md](docs/BLOOD_NOTES.md).

- **Play:** https://eno33.github.io/blood-factory/ (English) or
  https://eno33.github.io/blood-factory/fr/ (français). The menu switches language at any
  time and remembers the choice.
- **Status:** playable from start to finish: twenty-five levels then free play, touch controls, automatic
  save with export and import, tutorial and debug overlay. See
  [docs/ROADMAP.md](docs/ROADMAP.md) for what is left. The go/no-go rendering prototype
  stays at `/proto/`.

On an iPhone, Share then "Add to Home Screen" gives the game its own icon and the whole
screen. A game started there keeps its own save, separate from Safari's.

## How to play

| Gesture | Effect |
| --- | --- |
| Tap a building button, then tap the map | place that building, facing the way the Turn button shows |
| Tap a building of the kind in hand | turn it |
| Drag with the conveyor in hand | trace a line of conveyors; it is built when you lift your finger |
| Erase, then tap or drag | remove buildings (their cost is refunded) |
| Select, then tap a building | select it; drag moves the map |
| Two fingers | move the map; pinch to zoom |
| Undo | take back the last edit, a whole traced line at once |
| Select a building | see what it holds and why it stopped; choose what an assembler makes or what a dispenser gives out; remove it |
| Drag the express conveyor over conveyors | upgrade them (costs steel) |
| Swipe the build bar sideways | reach the buildings that do not fit the screen |
| Pause, x1 | stop time, or run it at x2 or x4 |
| Menu (the three bars) | copy the save as text, paste a save to load it, start a new game on a map of the size you choose, switch language, turn the sound off, read the tutorial again, show the debug overlay |

No application JavaScript is written by hand: the game is a freestanding WebAssembly module
and the only JS in the page is blood-web's own runtime.

## Requirements

| Tool | Version | Why |
| --- | --- | --- |
| Blood | 0.0.29 (pinned in `workspace.blood`) | compiler, tests, lints |
| Clang and `wasm-ld` | 16+ | Blood's native and WebAssembly back ends |
| Bun | 1.4+ | times the tick benchmark module on JavaScriptCore (tooling only) |
| Chromium or Chrome | any recent | headless browser test (`CHROME_BIN` overrides the lookup) |

To play, a browser needs WebGL2 and WebAssembly SIMD: Safari 16.4 or later on iPhone
([ADR 6](docs/adr/0006-browser-floor.md)).

Install Blood with its installer, pinned to the same version:

```sh
curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/v0.0.29/tools/install/install.sh -o install.sh
sh install.sh --version 0.0.29
export PATH="$HOME/.blood/bin:$PATH"
```

## Build

```sh
blood run factory.tools.main -- build                        # site in dist/, served from /
blood run factory.tools.main -- build --base /blood-factory  # as GitHub Pages serves it
```

## Test

```sh
blood run factory.tools.main -- verify --base /blood-factory
```

`verify` is what CI runs: `blood check`, `blood lint`, `blood test`, the tick budget, the
site build and the headless browser test, followed by a table of how long each step took. The steps also run on
their own:

```sh
blood check --all-errors   # types and ownership
blood lint
blood test                 # unit tests
blood run factory.tools.main -- browser --base /blood-factory   # build, then headless Chromium, iPhone-sized viewport
```

To look at a build in your own browser, serve it with the test's static server; it prints
the port it listens on:

```sh
blood run factory.browser.main -- serve dist /blood-factory
```

The browser test emulates an iPhone viewport, touch and user agent in Chromium. It is not
Safari and says nothing about a real iPhone.

## Benchmarks

```sh
blood run factory.tools.main -- bench   # native and WebAssembly tick cost at 1k, 10k, 50k objects
```

Results are recorded in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

## Layout

| Path | Contents |
| --- | --- |
| `packages/content` | game data: items, recipes, buildings, levels, balance |
| `packages/render` | camera, code-painted sprite atlas, WebGL2 frames |
| `packages/ui` | gestures, editing tools, HUD |
| `packages/sim` | the simulation: pure, deterministic, integer-only |
| `packages/app` | the game island: frame loop, effects, drawing |
| `packages/bench` | tick benchmarks, native and as a WASM module |
| `packages/persistence` | save format: versioned JSON text, validated on load |
| `packages/proto` | go/no-go prototype island (1k-50k WebGL2 sprites, touch, FPS, storage) |
| `packages/site` | static site builder (native Blood program) and CSS |
| `packages/tools` | repository tooling in Blood: `build` and the timed `verify` |
| `packages/browser` | headless browser test in Blood: static server, Chrome DevTools client, suites |
| `tools/` | the one tool that is not Blood: `wasm-bench.ts` times the benchmark module with Bun |
| `vendor/blood-web` | blood-web's WebGL2 adapter, unmodified, hash-pinned |
| `docs/` | see below |

## Documentation

| Document | What it answers |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | which module does what, and how they may depend on each other |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | the rules: items, recipes, buildings, how a tick works, levels |
| [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) | how to add a machine, a recipe, a level or a save version, and how to update Blood |
| [docs/PERFORMANCE.md](docs/PERFORMANCE.md) | every measurement, with machine and method |
| [docs/BLOOD_NOTES.md](docs/BLOOD_NOTES.md) | what Blood did well, what was missing, what broke, with reproductions |
| [docs/adr/](docs/adr/) | one note per decision: toolchain pins, prototype go/no-go, tooling, simulation model, save format, browser floor, canvas and DOM, languages, sound, art direction |
| [docs/ROADMAP.md](docs/ROADMAP.md) | what is done, what is not, how to resume |
| [CHANGELOG.md](CHANGELOG.md) | what changed |
