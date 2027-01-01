# 6. Browser floor: WebAssembly SIMD stays on, so Safari 16.4 or later

Date: 2027-01-01. Status: accepted.

## Context

Blood's `wasm32` target enables WebAssembly SIMD by default. The shipped `game.wasm`
contains 3 201 SIMD instructions (`llvm-objdump -d target/game.wasm`), most of them from
string and memory routines rather than from game code, plus bulk-memory and
saturating-conversion instructions. A browser without WebAssembly SIMD refuses the whole
module, and the page stays empty.

WebAssembly SIMD is supported from Safari 16.4 (March 2023), Chrome 91 and Firefox 89.
Safari 15.0 to 16.3 has the other features but not SIMD.

Building without SIMD (`BLOOD_CPU=-mno-simd128`) was measured on the benchmark module: the
tick takes the same time (233.3 µs against 233.5 µs at 10 000 objects), and the module
grows from 25.6 KB to 39.5 KB, 54% more (`docs/PERFORMANCE.md`).

## Decision

Keep Blood's default. The game requires **Safari 16.4 or later** on iPhone (iOS 16.4), and
the equivalent Chrome or Firefox elsewhere.

## Why

- The target is a current iPhone. iOS 16.4 runs on every iPhone since the iPhone 8 (2017);
  a phone that cannot run it cannot run current Safari for other reasons either.
- Supporting Safari 15.0-16.3 would make every visitor download a module about half as
  large again, to serve browsers that stopped receiving updates in 2023.
- One build, one thing to test. A second, SIMD-free build chosen at load time would need
  hand-written JavaScript to pick it, which the project does not allow.

## Consequences

- On an older browser the module is refused and the game does not start. What the page
  shows then has not been tested (no such browser was at hand); a friendly message would
  take hand-written JavaScript. The README states the requirement.
- If an older floor is ever needed, it is one environment variable in the two
  `blood build` commands of `packages/tools` and a larger download; nothing in the game
  depends on SIMD.
