# 3. Tooling: Blood first, Bun only to time WebAssembly, no npm packages

Date: 2026-12-31. Revised 2027-01-01: the browser test moved from Bun to Blood.
Status: accepted.

## Context

The project allows no dependency other than Blood and blood-web, with Bun admitted for
tooling. Tooling kept in the repository should itself be Blood wherever that is reasonable,
both to keep one language and because the project is a trial of Blood. The project needs a
build orchestrator, a site assembler, timing of its own checks, a static server and a headless
browser test at an iPhone-sized viewport.

## Decision

- **Blood** for everything that is processes, files and text:
  - `packages/site` assembles the site with `web.build.Site` (content hashes, GitHub Pages
    sub-path).
  - `packages/tools` (`blood run factory.tools.main -- build | verify`) builds the islands,
    checks the vendored adapter's SHA-256, runs every CI step and prints a timing table.
    CI runs exactly this program, so local and CI verification cannot drift apart.
  - `packages/browser` is the headless browser test: a static file server on Blood's
    `http` package, a Chrome DevTools Protocol client over `http`'s WebSocket client, and
    the suites. Touch input is injected with `Input.dispatchTouchEvent`, so the page
    receives real touch-type pointer events. It was first written in Bun (about 480 lines
    of TypeScript); the Blood version is about 600 lines and replaced it without changing
    a check.
- **Bun** (one TypeScript file, no `package.json`, no npm packages) only for
  `tools/wasm-bench.ts`, which times the tick benchmark module. A freestanding WebAssembly
  module has no clock, so something outside must time it, and Bun runs WebAssembly on
  JavaScriptCore, the engine Safari uses. Blood has no WebAssembly runtime to do this with.
- No Python, and no shell scripts beyond the few lines inside the CI action that install the
  toolchain (Blood cannot install itself).

## Consequences

- Nothing to install besides Blood, Bun and a Chromium binary; CI uses the runner's Chrome.
- The browser test needs two processes (the server and the driver), because the driver
  waits on the WebSocket and cannot serve files meanwhile. They are the same program run
  as `serve` and as `test`; `packages/tools` starts the first, reads the port it prints and
  passes it to the second.
- `http` brings its own dependencies (`tls`, `schedule`), which the workspace must grant
  capabilities to. The link to Chromium is a cleartext loopback WebSocket, so the program
  provides `tls.Disabled` and `http.LiteralLookup`: no TLS code runs and no name is resolved.
- The browser test runs in Chromium, not WebKit. It checks layout, input plumbing and that
  frames render; Safari-specific behaviour must be checked by hand on a device.
- None of this code ships to players: the deployed page contains only blood-web's runtime JS
  and the game's WebAssembly.
