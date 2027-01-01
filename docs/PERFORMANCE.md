# Performance

Every number here was measured, with the date, the machine and the method next to it.
Budgets that are missed are listed with what was tried. Nothing in this file is an estimate.

## Budgets

| Budget | Target | Status |
| --- | --- | --- |
| Frame rate on iPhone | 60 FPS | prototype: 60 FPS at 10 000 and at 50 000 sprites in Safari on an iPhone 18 Pro Max (owner's measurements, ADR 2). Render benchmarking is closed. The game itself: 60 FPS on the highest graphics setting on the owner's iPhone, reported on 2027-01-01 after the land was repainted (ADR 10, all four steps and the natural land); see "Frame rate of the game" below |
| Simulation tick | under 8 ms at 10 000 objects | **met**: 0.29 ms in WebAssembly on JavaScriptCore, 0.11 ms native (see below). Enforced in CI |
| Site weight | measured, not capped | the game page downloads 589 KB, 311 KB compressed; see below |

## Simulation tick

Measured on 2027-01-01, the day the tick was written, on the 4-core x86-64 cloud VM the
project is developed on (Intel Xeon, AVX2). No phone was involved: the WebAssembly numbers
are from Bun 1.4.5, which runs WebAssembly on JavaScriptCore, the engine Safari uses, but on
this VM's CPU.

**Workload.** `factory.sim.stress_world(objects)`: a map tiled with production blocks of 34
buildings (two iron miners merged into a furnace with coal from the side, a splitter sending
half the plates to storage and half to a gear assembler). Every kind of building is present
and everything runs. "Objects" are buildings; each also carries its items. The world is
warmed up for 600 ticks first, so conveyors are loaded and some are backed up.

**Method.** Native: `blood bench` (median of its samples, `-O3`). WebAssembly: the browser
module has no clock, so `tools/wasm-bench.ts` loads a benchmark module with no imports and
times its exported entry from outside: one call that builds and warms up the world, one that
also runs 2 000 ticks, and the difference divided by 2 000. Median of 7 rounds, each in a
fresh instance. Run both with `blood run factory.tools.main -- bench`.

| Objects | Map | Native `-O3` | WASM `--opt z` (shipped flags) | WASM `--opt 3` | Budget |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 020 | 32 x 45 | 9.1 µs | 23.8 µs | 13.1 µs | |
| 10 030 | 112 x 129 | 88.8 µs | 233.5 µs | 127.6 µs | 8 000 µs |
| 50 014 | 240 x 294 | 453 µs | 1 173 µs | 643 µs | |

**After the second half of the game was added** (fifteen items instead of eight, nine
kinds of building, status marks), measured the same way on the same VM later the same day:

| Objects | Native `-O3` | WASM `--opt z` (shipped flags) | Share of the budget |
| ---: | ---: | ---: | ---: |
| 1 020 | 11.3 µs | 30.0 µs | |
| 10 030 | 113.9 µs | 293.0 µs | 3.7% |
| 50 014 | not re-run | 1 502 µs | |

The tick is a quarter slower. Every building carries an inventory with one byte per item,
and a tick copies each building out of the grid and back, so seven more items are seven
more bytes copied per building per tick. The budget is still met 27 times over. The
figures in the rest of this section are the first measurements.

Reading the table:

- A tick at 10 000 objects takes **2.9% of the 8 ms budget** in the shipped WebAssembly
  build. At 20 ticks per second that is 4.7 ms of simulation per second of game time, and
  19 ms per second at speed x4.
- The cost is linear in the number of buildings: about 9 ns per building natively and 23 ns
  in WebAssembly, on maps from 32 x 45 to 240 x 294. Map size itself costs nothing: a tick
  visits buildings, not tiles.
- `--opt 3` makes the tick 1.8x faster and the module 40% larger (35 KB against 25 KB for
  the benchmark module). The site ships `--opt z`: the tick is nowhere near the budget, and
  bytes are paid by every visitor.
- Building without WebAssembly SIMD (`BLOOD_CPU=-mno-simd128`) gives the same times
  (233.3 µs at 10 000 objects) but a larger module: 39.5 KB against 25.6 KB. SIMD is on by
  default in Blood's `wasm32` target and Safari supports it from 16.4.

**In CI.** `verify` builds the benchmark module and runs a short version of the WebAssembly
measurement (400 ticks, 3 rounds). It fails if a tick at 10 000 objects exceeds 8 ms in any
round. The margin is about 34x, so runner noise cannot trip it; a real regression would.

Nothing was optimised: the first implementation met the budget. Known headroom if it is
ever needed: cells are copied out of and back into the grid on every visit, and the three
phases walk the building list three times.

## Frame rate of the game

**Measured by the owner:** 60 FPS on the highest graphics setting, on their iPhone (the
prototype was measured on an iPhone 18 Pro Max), on 2027-01-01, with relief, lamps,
post-processing and the natural land. The report gave no factory size, so this is the
frame rate of a game as they were playing it, not a stress test. The sections below
that call a cost "not measured on a phone" were written before this and stand as the
record of what each step added; the total is what the owner measured.

Not measured on a device by the author, who has none. What is known:

- The game draws the same way as the prototype (one instanced draw of textured quads),
  and fewer of them. A frame holds only what is on screen: on the 64 x 64 map that is at
  most 4 096 tiles, each with at most a deposit, a building and an item, so under 12 300
  sprites at the widest zoom with every tile built. The prototype held 60 FPS at 50 000
  on the owner's iPhone 18 Pro Max.
- Per frame the island also runs one to four ticks (0.02 ms each for a factory of a
  thousand buildings, measured above) and rebuilds the instance buffer.
- In headless Chromium with software WebGL on the development VM, the debug overlay
  reports 37 to 46 FPS and about 7 ms of island time per frame for a nearly empty map at
  1170 x 2532. Software rendering of a full-screen shader dominates that; it says nothing
  about a phone.

The debug overlay (menu, "Debug overlay") shows FPS, island time per frame and the sprite
count on the device itself. That is the number to read on a real iPhone.

## Cost of the new look

ADR 10 changed what a frame costs, and only part of that could be measured here.

- **Measured: the headless browser test.** On the software renderer (no GPU) the game
  page's suite went from 12 s to 23 s and the whole browser test from 17 s to 34 s, which
  makes it 64% of `verify` (52 s locally). The ground shader does four or five noise
  lookups for every pixel of a 1170 x 2532 canvas; a software renderer pays for each.
- **Measured again after the land and the deposits moved into the shader:** at three
  device pixels per CSS pixel the game page's suite takes 52 s and the French page's
  21 s on the software renderer, and on the CI machine a wait timed out. The tests
  therefore run at one device pixel per CSS pixel (`VIEW_DPR`), nine times fewer pixels:
  9.4 s and 4.0 s, 16 s for the whole browser test, 47 s for `verify`. `VIEW_SCALE=3`
  brings the phone's scale back for screenshots. Deposits no longer cost a sprite per
  tile.
- **Measured: sprites per frame.** One more per building (its shadow), one per working
  miner and assembler (the turning part), three per working furnace (glow, two puffs).
  A factory of a thousand buildings draws about 2 300 sprites instead of 1 100; the
  prototype held 60 FPS at 50 000 on the owner's phone.
- **Not measured: the ground shader on a phone's GPU.** It is new work on every pixel of
  every frame, and it grew: about eight noise lookups, four texture reads and, inside a
  deposit, nine cells searched. The owner reported the first version of it as smooth
  on an iPhone 18 Pro Max; this one has not been seen on a device. Nothing here can say what it costs on an iPhone; the debug overlay shows
  the frame rate there. If it is too much, the noise can be dropped to one octave or the
  canvas drawn at a lower resolution: both are one-line changes in the shader and the
  renderer.

## Site weight

Game page (`/`), 2027-01-01. The list of files is what the page actually downloaded in the
browser test, which prints it (`game: the page loaded ...`); sizes are the files in `dist/`
and `gzip -9` of them. GitHub Pages serves them compressed.

| Asset | Raw | Gzip |
| --- | ---: | ---: |
| `game.wasm` (the whole game) | 293.8 KB | 120.8 KB |
| blood-web boot runtime | 32.4 KB | 11.8 KB |
| blood-web host chunk (storage, clipboard, clock) | 38.6 KB | 13.5 KB |
| blood-web net chunk | 6.8 KB | 2.7 KB |
| WebGL2 adapter | 9.2 KB | 3.0 KB |
| Web Audio adapter | 12.0 KB | 4.3 KB |
| Sprite sheet for the HUD's icons (PNG, 42 sprites) | 45.9 KB | 45.9 KB |
| CSS (styles and icon rules) | 14.7 KB | 3.7 KB |
| HTML | 1.6 KB | 0.7 KB |
| Web manifest and 32-pixel icon | 1.2 KB | 1.1 KB |
| **Total** | **456.2 KB** | **207.6 KB** |

**After the new look (ADR 10)**, the same files measured again: 491.8 KB, 235.6 KB
compressed. `game.wasm` is 302.2 KB (124.4 KB), the sprite sheet 69.3 KB (shaded sprites
compress less than flat ones), the CSS 17.9 KB (4.4 KB).

**After the second half of the game** (29 items, 20 levels, 66 sprites): 588.6 KB, 310.8 KB
compressed. `game.wasm` is 330.3 KB (135.2 KB), the sprite sheet 132.5 KB, the CSS 20.7 KB
(5.0 KB). A tick of 10 000 objects costs 363 µs in WASM (4.5% of the budget), up from 293:
a machine's inventory holds 29 counts instead of 15.

**Atlas cells of 128 pixels.** The map's sprites are painted at 128 pixels a cell instead
of 64, so they stay sharp when the player zooms in on a phone with three device pixels
per CSS pixel. Painting the atlas takes 65 ms natively (`bench_paint_atlas`), once, when
the page opens; in WASM on a phone it was not measured. The sheet the HUD downloads is
the same picture at half size (`paint_icon_sheet`): at full size it weighed 291 KB for
icons shown at 18 to 34 pixels.

**Materials (ADR 10, step 1).** With the furnace and the conveyors painted from
materials, painting the atlas takes 117 ms natively instead of 65 ms (it was 145 ms
before each material was limited to the pixels where it shows). Six sprites out of 66
used materials then. With every machine, the crates and the mined items done, it takes
148 ms. It is paid once, when the page opens; in WASM on a phone it is not measured.

**Relief (ADR 10, step 2).** Painting the atlas of normals takes 8 ms natively
(`bench_paint_normals`). Both atlases are sent to the GPU at three sizes: 6.3 MB each at
full size, 16.5 MB in all, once, when the page opens; the time that takes in a browser is
not measured. Per frame the sprite shader reads one more texture and does one
normalisation and one power per pixel of a sprite; its cost on a phone is not measured.

**Lamps (ADR 10, step 3).** Every pixel of the ground and of every sprite now loops over
eight lamps (a comparison each when they are out, a distance and a square when lit).
Its cost on a phone is not measured; the low setting sends none.

**Post-processing (ADR 10, step 4).** On the fine setting a frame is five draws more:
the sprites again at a quarter of the size, two blur passes at that size, and one
full-screen pass of a texture read, a curve and a grade; plus a texture the size of the
canvas (11.9 MB at 1170 x 2532) and two a sixteenth of it. In the headless test, at one
device pixel per CSS pixel on a software renderer, the game page's suite went from 9 s
to 17 s with steps 2 to 4. On a phone none of it is measured. The low setting skips all
of it and draws at half the resolution.

**The land reworked.** On the fine setting every pixel of the ground now searches nine
cells of the scatter (before, only pixels inside a deposit did) and reads three more
noises (the slope to the south, and two to bend the map for the deposits). In the
headless test the game page's suite takes 19 s instead of 17 s. On a phone it is not
measured; the low setting skips the scatter outside deposits.

**The land made natural.** The ground's relief is now four lookups of a noise that
returns its slope (two of them only up close on the fine setting), instead of separate
lookups for slopes; the scatter is searched only where a stone or a lump may lie. In the
headless test the game page's suite takes 20 s (19 s before). Painting the atlas takes
157 ms natively with the leafier crowns. On a phone none of it is measured.

**Surfaces, water and haze.** The sprite shader now does a reflection, a second power
and a rim term per pixel and a power per lamp; the ground adds three noises where water
stands; the last pass adds two noises per pixel and one per lamp. In the headless test
the game page's suite takes 28 s. The owner measured 60 FPS on the highest setting
before these were added; they have not been measured on a phone since.

**Opening time: the atlas now takes 301 ms to paint natively** (`bench_paint_atlas`; 157 ms
before the tiers and the fittings, 367 ms before two of the materials were limited to
where they show). Eighteen machine sprites are each painted with the worn casing and
the fittings, and the idle and working pictures of a machine paint the same casing
twice. It is paid once, when the page opens, behind the title screen; in WASM on a
phone it is not measured and could be around a second. The known way down is to paint
each casing once and reuse it for both pictures; it is not done.

The sprite sheet is the one new download of the interface work: the DOM cannot draw
from the WebGL texture, so the pictures travel once more as an image (ADR 7).

(1 KB is 1 000 bytes here, as in the rest of this file.) The module grew with the game:
137 KB when it only drew the map, 163 KB with the build bar, 244 KB with five levels,
286 KB with ten levels, French, sound, nine buildings and fifteen items, 294 KB with the
illustrated interface. The largest single step was the save format (JSON encoding and
decoding with validation). No image, font or sound file is downloaded; sprites are painted
at start-up.

Prototype page (`/proto/`), 2027-01-01, from the site builder's report:

| Asset | Raw | Gzip |
| --- | ---: | ---: |
| `proto.wasm` | 127 KB | 54 KB |
| blood-web boot runtime | 32 KB | 12 KB |
| blood-web lazy chunks (host, net, motion) | 48 KB | 17 KB |
| WebGL2 adapter | 9 KB | 3 KB |
| CSS | 3 KB | 1 KB |

## Where development time goes

Measured on 2027-01-01. "Local" is the 4-core cloud VM the project is developed on; "CI" is a
GitHub-hosted `ubuntu-24.04` runner. Step times come from `blood run factory.tools.main --
verify`, which prints this table on every run and writes it to the CI job summary.

### Install

| Step | Local | CI |
| --- | ---: | ---: |
| Blood 0.0.29: download, SHA-256 check, extract (249 MB on disk) | 4.3 s | 3.6 s (1.2 s from cache) |
| Clang and `wasm-ld` | preinstalled | 11.5 s with `apt-get`, 0.3 s using the runner's `clang-18` / `wasm-ld-18` |
| Bun | preinstalled | 1.6 s |

### Verify (check, lint, test, build, browser test)

| Step | Local, cold caches | Local, warm | CI run 1, cold | CI, compile cache restored |
| --- | ---: | ---: | ---: | ---: |
| compile the tools (`blood run`) | 5.0 s | 0.8 s | 7.8 s | 0.0 s |
| `blood check` | 0.8 s | 0.0 s | 1.1 s | 0.1 s |
| `blood lint` | 0.1 s | 0.0 s | 0.1 s | 0.1 s |
| `blood test` (11 tests) | 0.4 s | 0.5 s | 0.8 s | 1.2 s |
| build `proto.wasm` (`--opt z --lto full`) | 7.7 s | 1.9 s | 9.4 s | 1.9 s |
| build the site builder | 3.0 s | 1.8 s | 4.6 s | 1.8 s |
| assemble the site | 0.0 s | 0.0 s | 0.0 s | 0.0 s |
| browser test | 5.0 s | 3.7 s | 14.3 s | 18.5 s (with the 50k tier added) |

### Whole CI job

| Run | Wall time | What changed |
| --- | ---: | --- |
| 1 (first pull request) | 67 s | baseline |
| 2 | 38 s | no `apt-get`; fixed sleeps in the browser test replaced by waits on conditions |
| 3 (main, with deploy) | 59 s + 9 s deploy | first run that saves the compile cache (9 s upload) |
| 4 (pull request) | 44 s | compile cache restored: Blood steps 24 s -> 5 s; the new 50k tier costs 4 s more in the browser test |
| 5 (pull request) | 41 s | render benchmark removed from the browser test; Chromium launch took 13.3 s |
| 6 (pull request) | 27 s | Chrome warmed up in the background during setup: launch 0.4 s, whole verify step 6 s |

## What was optimised, slowest first

1. **`apt-get install clang lld` (11.5 s, 17% of run 1).** The runner image already ships
   `clang-18` and `wasm-ld-18`; only the unversioned names are missing. The setup action now
   finds the versioned binaries and passes them through `BLOOD_CC` and `BLOOD_WASM_LD`, and
   falls back to `apt-get` only when none exists.
2. **Cold compiles (tools 7.8 s, WASM 9.4 s, site builder 4.6 s).** Blood's caches are
   content-addressed, so the setup action restores `BLOOD_CACHE_DIR` and the store from the
   last `main` build (144 MB, 3 s to restore). Pull requests restore only; `main` saves.
   Result: 21.8 s -> 3.7 s for those three steps.
3. **Browser test sleeps (about 3 s of fixed waiting).** Replaced by waits on the condition
   being tested. Local time went from 5.0 s to 3.7 s.
4. **Render benchmarking in the browser test (about 3 s).** Once real-device numbers existed
   (ADR 2), the 50k tier and the FPS sampling were removed from the automated test.

5. **Chromium start-up on the runner (10-13 s in three runs out of four).** The browser test
   prints the wall time of each phase (`PHASES` line), and a launch slower than 2 s prints
   Chromium's own start-up output. That output showed Chrome's first log line 8 s after the
   process started: the time goes into reading a 250 MB binary from a cold disk, not into
   anything the test does. The setup action now starts Chrome once in the background while
   the toolchain is installed and the Blood steps run. Launch in the next run: 0.4 s.

   | Phase of the browser test | Cold Chrome (run 5) | Warmed up (run 6) |
   | --- | ---: | ---: |
   | launch Chromium | 13.3 s | 0.4 s |
   | load page and mount island | 0.4 s | 0.2 s |
   | first frames and FPS sample | 0.8 s | 0.9 s |
   | everything else | 3.0 s | 2.0 s |

## Verify today

2027-01-01, with the game complete (161 tests, 11 of them property tests run with 200
seeds, and 30 browser checks). Local is the development VM with warm caches. CI is the run
on `main` after the browser test moved to Blood, so `check` and `build browser test`
compiled the `http` package for the first time there; later runs restore it from the cache.

| Step | Local, warm | CI (`main`) |
| --- | ---: | ---: |
| `blood check` | 0.0 s | 7.0 s |
| `blood lint` | 0.0 s | 0.4 s |
| `blood test` | 2.5 s | 2.8 s |
| property tests, 200 seeds | 6.8 s | 6.8 s |
| build `bench.wasm` and check the tick budget | 2.7 s | 2.6 s |
| build `game.wasm` | 4.0 s | 3.6 s |
| build `proto.wasm` | 1.5 s | 1.3 s |
| build the site builder, assemble the site | 0.0 s | 0.2 s |
| build the browser test | 2.2 s | 6.1 s |
| browser test | 11.3 s | 10.9 s |
| **total** | **31.5 s** | **42.3 s** |

The whole CI job on `main` took 98 s: 23 s of setup, 47 s in `verify`, 15 s saving the
compile cache, the rest runner overhead; the deploy job took 10 s more.

The browser test is the slowest step and almost all of it is Chromium rendering the game
with software WebGL (9 s for the game page). The property tests come next; their cost is
the seed count, chosen in `packages/tools` (`PROPERTY_SEEDS`).

## What is left

In run 6 the job took 27 s: 13 s to set up (three cache restores: Bun, the Blood archive and
the 144 MB compile cache), 6 s to verify, and 8 s of runner overhead and uploads. The
project's own work is the 6 s. The run after it launched Chromium in 0.3 s, so the
warm-up result holds across two runs.
