// Headless browser test of the built site in an iPhone-sized Chromium viewport.
// Usage: bun tools/browser-test.ts [DIST_DIR] [BASE_PATH]
//
// One Chromium is launched and shared by the suites in tools/tests/. This emulates an
// iPhone's viewport, touch input and user agent in Chromium. It is not Safari and proves
// nothing about a real iPhone.
import { Browser } from "./lib/cdp";
import { serveSite } from "./lib/serve";
import { testGame } from "./tests/game";
import { testProto } from "./tests/proto";

export type Suite = {
  browser: Browser;
  /// URL of a page of the site, e.g. url("/proto/").
  url: (path: string) => string;
  /// Records one assertion.
  check: (ok: boolean, what: string) => void;
  /// Ends a named phase; its wall time is printed at the end.
  phase: (name: string) => void;
};

const dist = process.argv[2] ?? "dist";
const base = process.argv[3] ?? "";
const server = serveSite(dist, base);

let failed = false;
const phases: [string, number][] = [];
let phaseStart = performance.now();
const phase = (name: string) => {
  const now = performance.now();
  phases.push([name, now - phaseStart]);
  phaseStart = now;
};

const browser = await Browser.launch();
phase("launch Chromium");
const suite: Suite = {
  browser,
  url: (path) => `http://localhost:${server.port}${base}${path}`,
  check: (ok, what) => {
    console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
    if (!ok) failed = true;
  },
  phase,
};

try {
  await testGame(suite);
  await browser.newTab();
  await testProto(suite);
  suite.check(browser.errors.length === 0, `no console errors${browser.errors.length ? ": " + browser.errors.join(" | ") : ""}`);
} catch (e) {
  console.log(`FAIL ${(e as Error).message}`);
  for (const l of browser.logs.slice(-20)) console.log("  log:", l);
  failed = true;
} finally {
  await browser.close();
  server.stop(true);
  phase("close");
}
console.log("PHASES " + phases.map(([n, ms]) => `${n}: ${(ms / 1000).toFixed(1)}s`).join(", "));
process.exit(failed ? 1 : 0);
