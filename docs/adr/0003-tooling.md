# 3. Tooling: Bun scripts and a DevTools-protocol browser driver, no npm packages

Date: 2026-12-31. Status: accepted.

## Context

The project allows no dependency other than Blood and blood-web, with Bun admitted for
tooling. It still needs a build orchestrator, a static server and a headless browser test at
an iPhone-sized viewport.

## Decision

- Tooling lives in `tools/` as TypeScript run by Bun, with no `package.json` and no npm
  packages.
- The headless test drives Chromium directly over the Chrome DevTools Protocol
  (`tools/lib/cdp.ts`, about 200 lines) instead of Playwright or Puppeteer. Touch input is
  injected with `Input.dispatchTouchEvent`, so the page receives real touch-type pointer
  events.
- The site itself is assembled by a native Blood program (`packages/site`) using
  `web.build.Site`, which handles content hashes and the GitHub Pages sub-path.

## Consequences

- Nothing to install besides Bun and a Chromium binary; CI uses the runner's Chrome.
- The test runs in Chromium, not WebKit. It checks layout, input plumbing and that frames
  render; Safari-specific behaviour must be checked by hand on a device.
- None of this code ships to players: the deployed page contains only blood-web's runtime JS
  and the game's WebAssembly.
