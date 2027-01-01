# Performance

Every number here was measured, with the date, the machine and the method next to it.
Budgets that are missed are listed with what was tried. Nothing in this file is an estimate.

## Budgets

| Budget | Target | Status |
| --- | --- | --- |
| Frame rate on iPhone | 60 FPS | prototype: 60 FPS at 10 000 and at 50 000 sprites in Safari on an iPhone 18 Pro Max (owner's measurements, ADR 2). Render benchmarking is closed; the game itself is not built yet |
| Simulation tick | under 8 ms at 10 000 objects | **met**: 0.23 ms in WebAssembly on JavaScriptCore, 0.09 ms native (see below). Enforced in CI |
| Site weight | measured, not capped | prototype page: see below |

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

## Site weight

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

## What is left

In run 6 the job took 27 s: 13 s to set up (three cache restores: Bun, the Blood archive and
the 144 MB compile cache), 6 s to verify, and 8 s of runner overhead and uploads. The
project's own work is the 6 s. The run after it launched Chromium in 0.3 s, so the
warm-up result holds across two runs.
