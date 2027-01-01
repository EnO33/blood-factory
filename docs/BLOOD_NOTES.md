# Blood notes

Field notes from building this game with Blood 0.0.29 and blood-web `98c9d05`: what worked,
what was missing and what broke, each with a minimal reproduction where there is one.
Blood is pre-alpha, so every entry names the version it was observed on.

## Strengths

- **Fast feedback.** `blood check` on the workspace takes under a second and a full
  `wasm32` release build of an island takes 2-7 seconds on a 4-core VM.
- **The prototype compiled on the first attempt** after reading the skill file and the
  blood-web sources: about 300 lines using closures, pattern matching, services and a
  third-party package. The syntax reference matches the compiler.
- **Tests show values.** A failing `assert a == b` prints both sides (`1000 != 10000`), which
  found a real bug in the prototype's restore path within minutes.
- **`blood map --sig 'std.f32.*'`** lists signatures offline; there is no need to guess an API.
- **Property tests shrink well.** The first property test over random commands failed on its
  first run and was reduced from 200 commands to one: placing and removing a building left
  the bookkeeping counters changed. The report gives a replay token; after the fix the token
  is reported as `drifted` rather than silently passing.
- **Fast generated code, first time.** The simulation tick was written for clarity (cells
  copied in and out of the grid, three passes per tick) and measured on the day it was
  written: 9 ns per building per tick natively and 23 ns in WebAssembly, 34x under the
  project's budget with no optimisation work.
- **`blood bench` is built in.** A `pub fn bench_*(mut b: std.perf.Bencher) -> u64` is all a
  benchmark needs.
- **Model checking is a library call.** `verify.spec<M, S, A>(model).explore(..)` walks every
  reachable state of a `Model` (four functions: `init`, `actions`, `step`, `check`). The two
  models here drive the real simulation, visit 508 and 1 140 states, and run in 0.7 s
  together. A violated invariant comes with a shortest trace: a deliberately broken splitter
  was reported "after 18 steps".
- **Services work where they are needed.** blood-web stores `on` as a plain function value,
  which cannot declare `needs`. A `provide { Clock.Frame(now) } { .. }` inside it is accepted,
  and a stateful layer built on `std.sync.Mutex` compiles for freestanding `wasm32` with no
  imports.
- **Capabilities.** Every package here declares `caps: []` except the site builder, so the
  compiler guarantees the game code cannot touch files, network or clock.

## Gaps and friction

### blood-web: the WebGL2 adapter is not part of the embedded runtime

`web.runtime` embeds the core bundles, and `web.build.Site` emits them automatically, but the
optional adapters (`blood-gpu`, `blood-canvas2d`, `blood-audio`) are neither embedded nor
known to the site builder. A project that depends on `pkg/web` through Git gets the Blood API
(`web.GpuBuffer`, `Cmds.gpu`) without the JS half, and `Cmds.gpu` then does nothing, silently.

Workaround: vendor `js/blood-gpu.min.js` from the same commit and add it with
`site.add_asset` plus a `web.Head.Tag.script` (see `packages/site/site.blood`).

### blood-web: `Site.base_path` warns about `build-manifest.json`

Setting `site.base_path = "/blood-factory"` for a GitHub Pages project site prints a warning
suggesting `Site.for_subpath`, although `dist/` is the site root in that setup. Setting
`site.emit_manifest = false` silences it.

### No clock on `wasm32-unknown-unknown`

`std.perf.now_ns()` compiles for the freestanding target but returns `0`, because the module
has no imports to ask the host for time. It is documented as needing no `.Clock` capability,
so nothing warns about it.

```blood
namespace hello

@export("bw_call")
pub fn bw_call(op: u32, h: u64, arg: u32, input: [u8], mut out: [u8]) -> u64 {
    std.perf.now_ns()
}
```

```sh
blood build hello.bw_call -o h.wasm --emit cdylib --target wasm32-unknown-unknown
# WebAssembly.Module.imports(module) is [], and bw_call(...) returns 0n on every call.
```

Consequence for this project: code running in the browser cannot time itself. Frame time
comes from blood-web's frame event, and tick cost is measured from outside the module
(see `docs/ARCHITECTURE.md`, "Performance").

### Constant tables cannot hold borrowed text, and cannot be lent out

A `const` array of structs is the natural shape for game data. Three things get in the way
when a row has a name:

```blood
@derive(Copy)
pub struct Spec { pub name: str, pub cost: u32 }          // invalid_copy: text never copies

@derive(Copy)
pub struct Spec { pub name: view str, pub cost: u32 }
pub const SPECS: [Spec; 1] = [Spec { name: "Miner", cost: 10u32 }]
// invalid_const_expression: unsupported const field type

pub struct Spec { pub name: str, pub cost: u32 }          // not Copy: accepted as a const...
pub const SPECS: [Spec; 1] = [Spec { name: "Miner", cost: 10u32 }]
pub fn spec(i: u64) -> view Spec { SPECS[i] }            // ...but view_escapes: cannot lend a row
```

So a row with text is either not `Copy` (and must be cloned out of the table on every lookup)
or not allowed in a `const`. Workaround used in `packages/content`: numeric `Copy` rows in
`const` tables, and display text in `match` functions (`Kind.name()`, `level_title(i)`). The
numbers stay in one table; the text lives beside it rather than in it.

### Private methods are file-private, private functions are package-private

`priv fn World.grant(mut w: World, ...)` can be called as `w.grant(..)` only in the file that
declares it; from a sibling file of the same package and namespace the call fails with
`dot_call: no method .grant`. A private free function `priv fn grant(mut w: World, ...)` is
visible across the package. So a helper shared by two files of one package cannot be a
method; `packages/sim` uses free functions for those.

### A formatted string cannot be passed straight to a `view str` option

blood-web's element options are `view str` fields, and a format literal is a temporary:

```blood
v.el("button", key: "build-${i}") { v => .. }
// view_escapes: the view borrows local `__fmt0` past its scope
```

Binding it first works: `let key = "build-${i}"` then `key: key`. The diagnostic names a
local the source does not contain (`__fmt0`), which takes a moment to decode.

### A helper cannot provide services to the closure it is given

The natural way to avoid repeating a `provide` block is a helper that takes the body:

```blood
priv fn with_effects(now: f64, mut cmds: web.Cmds<Msg>, body: () -> ()) {
    let writes = provide { Clock.Frame(now), Storage.Outbox() } { body(); StorageLog.drain() }
    ..
}

with_effects(e.now_ms, mut cmds) { s.saving.autosave(s.world) }
// service_wiring: this call needs `Storage`, which the enclosing definition does not hold
```

A closure literal is checked against the services of the function it is written in, not
those of the function that calls it (the effects guide says so: "inline callback literals
inherit the caller's ambient `needs`"). So the `provide` block has to be written out at each
of the three places the island needs it. Consistent, but it rules out the
"run this under these layers" helper.

### An array's length must be a written-out number

```blood
const ITEM_COUNT: u64 = 15
let stock: [u32; ITEM_COUNT] = [0u32; ITEM_COUNT]
// syntax_error: expected a written-out number as the array's length, as in `[u8; 4]`
```

Every per-item array in the simulation, the save and the HUD is therefore `[T; 15]` with
the 15 repeated (33 places). Adding seven items meant replacing `; 8]` by `; 15]` across
eight files; the compiler then checked every one, since a table of the wrong length does
not type-check, but the number cannot be named. A `Vec` would work and cost an allocation
per world and per cell.

### `??` does not take a `Result`

`a ?? b` works on an `Option` and on a call that `fails`, but not on a `Result<T, E>` value:

```blood
let world = factory.sim.World.new(config) ?? fallback()
// type_mismatch: `??` needs an `Option`-shaped enum
```

The project's API returns `Result` for user-facing errors, so every such call site needs a
`match` or `let .Ok(x) = .. else { .. }`. Not a bug, but the two error styles (`fails` and
`Result`) do not share their operators.

### Property tests run 8 cases unless asked for more

`blood test` tries 8 seeds for a `test "..." (seed: u64, mut random: std.Tape)` and says so
(`pass cases=8`), which is easy to read as "the property holds". The map generator passed
with 8 and failed on seed 32 of `blood test --seeds 300`: on small maps two starting deposits
could overlap. There is no manifest setting for the default, so `packages/tools` runs a
second pass with `--seeds 200` (about 6 s for four properties). `--seeds` skips unseeded
tests, so it cannot simply replace the first pass.

### `blood lint` exits 0 when it only has advice

`blood lint` returns 0 for advice-level findings (`unmarked_copy`, `silent_try_discard`,
`forwarding_twin`, ...) and there is no flag to make them fail, so a CI step that runs it
passes while printing findings. `packages/tools` therefore captures the output and requires
the line `ok: 0 lint findings`.

The opt-in `"lexicon": true` rules in `blood-lint.json` are worth enabling: on this code they
flagged `DEFAULT_*` constants and three one-line forwarding functions (`Dir.right`, `left`,
`back`), which became one `Dir.toward(side)` with a `Side` enum that the simulation needed
anyway.

## Tooling in Blood

Repository tooling is written in Blood where that is reasonable (ADR 3).

| Tool | Language | Notes |
| --- | --- | --- |
| Site assembly (`packages/site`) | Blood | `web.build.Site` |
| Build and timed verification (`packages/tools`) | Blood | `std.sys.Process`, `std.time.Timer`, `std.crypto.sha256`, `@derive(cli.Command)`; about 170 lines, worked on the first run |
| Static server for tests (`packages/browser/serve.blood`) | Blood | `http.App` layer, `http.serve_on`; first in Bun, ported |
| Headless browser driver and suites (`packages/browser`) | Blood | `http.WsConn`, `std.sys.spawn_io`, `std.json.Value`, `std.enc.base64_decode_vec`; first in Bun, ported |
| Timing the tick benchmark module (`tools/wasm-bench.ts`) | Bun | needs a WebAssembly runtime with a clock; Blood has none |
| Toolchain install in CI | shell in the CI action | Blood cannot install itself |

### Porting the browser test from Bun to Blood

The browser test was first written in TypeScript for Bun: a static server, a Chrome
DevTools Protocol client over a WebSocket, a child process whose stderr is read while it
runs, JSON both ways. All of it exists in Blood 0.0.29, and the port worked: a 60-line probe
that launched Chromium and got an answer to `Browser.getVersion` ran on the second try, and
the complete suite (29 checks) passed the first time it compiled. It takes the same time as
the Bun version (about 11 s, almost all of it Chromium). A cold build of the program with
`http` and `tls` takes 9.6 s; with the compile cache, 2 s.

What made it pleasant:

- `http.WsConn` is a blocking WebSocket client with deadlines, which is exactly what a
  request-then-wait-for-the-answer protocol wants. No callbacks, no event loop.
- `tls.Disabled` and `http.LiteralLookup` are honest layers for a loopback tool: the program
  states that it does no TLS and resolves no names, and links no C code.
- `IoChild` and the listener socket are linear values. The compiler refused the first
  version of the server because one failure path forgot to close the listener, and the
  first version of `launch` would have leaked a Chromium process if the WebSocket could not
  be dialled. The TypeScript version had that leak.
- `std.json.Value` for answers whose shape is not worth a struct.

What cost time:

- **A raw string ends at the first `"#`**, and CSS selectors for ids are exactly that:
  `r#"document.querySelector("#stage")"#` ends after `(`. The message is "a comment starts
  with `//`", which points at the wrong thing. The suites use `getElementById('stage')`.
- **Transitive capability grants live only in the workspace root.** `http` needs `tls.io`
  and `schedule`; the `Grant` entries for them are refused in the package that depends on
  `http` and must go in `workspace.blood`, so a grant for one tool is visible to the whole
  workspace. `blood pkg lock` prints the exact lines to add, which helps.
- **The sources on GitHub are ahead of the release.** The repository's `main` has
  `std.fs_ops.TempDir.create`; 0.0.29 has `std.test.TempDir.with_prefix`. Reading the
  repository to learn an API is unreliable; `blood show NAME` and `blood map NAMESPACE`
  answer for the installed version.
- **A program cannot easily find its own path.** `std.os.args()` leaves the program name
  out and `std.os.self_path()` needs `std.os.Libc`. The test wanted to start a second copy
  of itself as the server; instead `packages/tools` starts both.
- **No in-process concurrency without more machinery.** `http.serve_on` blocks, and so
  does waiting on a WebSocket. Blood has tasks, but two processes were simpler than
  learning how services cross task boundaries.
- **A catch-all `catch` arm cannot print the error** when several error types reach it
  ("can only ignore the error or raise it again"): each type needs its own arm.
- **`needs` rows repeat.** Every driver function carries
  `needs { std.sys.Net, std.sys.Poll, std.sys.Clock, std.sys.Random, tls.Tls }` because
  `WsConn` does; there is no way to name that set once.

Things that went well writing the tools in Blood:

- A Blood program can run `blood` itself as a child process: `blood run factory.tools.main`
  spawning `blood build` and `blood test` against the same store works.
- `@derive(cli.Command)` gives `--help`, defaults and usage errors from a struct.

## Notes on testing in a headless browser

- **The "no console errors" check earns its place.** A uniform declared in both shaders
  with different default precisions (`highp` in the vertex shader, `mediump` in the
  fragment shader) fails to link. Nothing in Blood can see that; the game simply drew no
  sprites. blood-web's adapter logs the link error, and the browser test fails on any
  logged error.
- **Screenshots can exceed the WebSocket client's limits.** `http.WsClientConfig` accepts
  frames of 1 MB and messages of 4 MB by default; a screenshot of noisy ground is larger
  and the connection then fails with no useful message on the caller's side. The driver
  raises both limits.

Not about Blood, but they cost time here:

- **Read WebGL pixels inside a frame.** blood-web's adapter creates the context without
  `preserveDrawingBuffer`, so `readPixels` outside a `requestAnimationFrame` callback sees an
  empty buffer.
- **`Runtime.evaluate` cannot return a DOM node by value** once blood-web has attached
  handlers to it; return a boolean (`!!document.querySelector(..)`).
- **One tab per suite.** In headless Chromium, synthetic touch events stop arriving on the
  page opened after a page on which a two-finger gesture was dispatched. On the same page
  touches keep working after a pinch. Each suite therefore runs in a fresh tab. This was only
  observed with synthetic touch input and says nothing about a real device.
