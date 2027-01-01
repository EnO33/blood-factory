# 3. Tooling: Blood first, Bun only for the browser driver, no npm packages

Date: 2026-12-31. Status: accepted.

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
- **Bun** (TypeScript, no `package.json`, no npm packages) for the headless browser test:
  `tools/lib/cdp.ts` drives Chromium over the Chrome DevTools Protocol and
  `tools/lib/serve.ts` serves the built site. Touch input is injected with
  `Input.dispatchTouchEvent`, so the page receives real touch-type pointer events.
  `docs/BLOOD_NOTES.md` records what keeps this part out of Blood for now.
- No Python, and no shell scripts beyond the few lines inside the CI action that install the
  toolchain (Blood cannot install itself).

## Consequences

- Nothing to install besides Blood, Bun and a Chromium binary; CI uses the runner's Chrome.
- The browser test runs in Chromium, not WebKit. It checks layout, input plumbing and that
  frames render; Safari-specific behaviour must be checked by hand on a device.
- None of this code ships to players: the deployed page contains only blood-web's runtime JS
  and the game's WebAssembly.
