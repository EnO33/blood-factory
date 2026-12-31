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
