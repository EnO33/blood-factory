# 2. Go: build the game on blood-web's WebGL2 adapter and pointer events

Date: 2026-12-31. Status: accepted.

## Context

The game needs a WebGL2 canvas, multi-touch input, a frame loop and local storage on iPhone
Safari, with no hand-written application JavaScript. Blood and blood-web are pre-alpha, so this
had to be proven before building the game. The stop condition was: WebGL2 or touch impossible
without custom JS.

## What the prototype proved

`packages/proto` is one freestanding `wasm32-unknown-unknown` island. Everything below goes
through blood-web's own runtime (`blood-boot`, `blood-host`, `blood-gpu`); the repository
contains no application JS.

| Need | blood-web API | Result |
| --- | --- | --- |
| WebGL2 | `web.GpuBuffer` (BWGL command buffer) + `Cmds.gpu` | instanced quads from a texture atlas painted in Blood |
| Frame loop | `Subs.animation_frame` | one message per frame with `dt`, viewport size and DPR |
| Touch | `View.on(web.POINTER_DOWN / MOVE / UP / CANCEL)` + `Cmds.set_pointer_capture` | one-finger pan and two-finger pinch, tracked by `pointer_id` |
| Storage | `Cmds.storage_get` / `storage_set` + `Subs.storage` | sprite count survives a reload |
| Audio | not used | the page never touches Web Audio |

## Measurements

### On a real device

Measured by the repository owner on 2027-01-01, in Safari on an **iPhone 18 Pro Max**:
**60 FPS with 10 000 sprites** (`/proto/`, the build deployed from this pull request's
parent). This is the only real-device number in this document; everything below comes from
an emulated viewport.

60 FPS is the display's frame cap in that test, so 10 000 sprites is a lower bound on what
the device sustains, not its limit. The 25 000 and 50 000 tiers were added afterwards to find
where the frame rate starts to drop; results will be added here when they are measured.

| Sprites | Safari, iPhone 18 Pro Max |
| --- | --- |
| 10 000 | 60 FPS |
| 25 000 | not measured yet |
| 50 000 | not measured yet |

### In the headless test

Headless Chromium 1243 with SwiftShader (software GL), 390x844 viewport at DPR 3
(1170x2532 backing store), on a 4-core cloud VM:

| Sprites | FPS |
| --- | --- |
| 1 000 | 52-56 |
| 10 000 | 35-38 |
| 50 000 | 10 |

Every sprite position is recomputed in Blood each frame (two trig calls per sprite) and the
whole instance buffer (240 KB at 10 000 sprites) is re-uploaded. Software GL at 3 megapixels
is far slower than a phone GPU, so these numbers are a floor for the pipeline, not a prediction
for an iPhone.

Size of the prototype page: `proto.wasm` 127 KB (54 KB gzip), blood-web runtime JS 32 KB
(12 KB gzip) plus 48 KB lazy chunks (17 KB gzip), WebGL2 adapter 9 KB (3 KB gzip).

## Decision

Go. The game renders through `web.GpuBuffer` with instanced sprites and handles input through
pointer events.

## Consequences

- Rendering is limited to what the BWGL command buffer offers: float vertex attributes only,
  `drawArrays` and `drawArraysInstanced`, RGBA textures. That is enough for a 2D sprite game.
- The freestanding WASM module has no clock. Frame time comes from the host's frame event;
  see ADR 4 for how the simulation uses it.
- The prototype stays in the repository as a rendering stress test.
