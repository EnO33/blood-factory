# 4. Simulation: fixed step, integers, one seeded stream, configurable map

Date: 2027-01-01. Status: accepted.

## Context

The game must behave the same on every device and in every test: saves must reload into the
same state, a recorded list of commands must replay to the same result, and property tests
need a simulation they can run thousands of times natively. The browser module has no clock
and no entropy of its own (it is a freestanding WebAssembly module with no imports).

## Decision

- **The simulation is a pure package** (`packages/sim`, `caps: []`): no DOM, no clock, no
  storage, no ambient randomness. Time and the seed are passed in.
- **Fixed step of 20 ticks per second.** The app converts frame time into a whole number of
  ticks; the renderer interpolates. Game speed (pause, x1, x2, x4) changes how many ticks
  run per second of real time, never what a tick does.
- **Integer arithmetic only.** No `f32` or `f64` in `sim`. Floating point is confined to
  rendering and input.
- **One random stream.** Every random choice draws from SplitMix64 seeded with the map seed
  (`factory.sim.Stream`, a thin wrapper over `std.rand.splitmix_word`). SplitMix64 is a
  published algorithm and a test pins its first outputs, so a seed keeps meaning the same map
  across platforms and Blood versions. A save therefore stores the seed, not the ore layer.
- **The map size is configuration.** `MapConfig { width, height, seed }` accepts 16 to 1024
  tiles per side and defaults to 64 x 64. The starting deposits are placed relative to the
  centre and the number of further deposits scales with the area, so any size starts with
  iron, copper and coal in view. A property test checks this over random seeds and sizes.
- **Player actions are commands.** A command is a value; applying one returns its inverse or
  a typed rejection, never a trap.

## Consequences

- Determinism is testable: same seed and same commands must give the same state digest.
- Positions are `u16` per axis and per-tile arrays are indexed by `y * width + x`; a 1024 x
  1024 map is about a million tiles, so per-tile data must stay small.
- Anything that needs real time (autosave cadence, frame pacing) lives in `app`, outside the
  simulation.
