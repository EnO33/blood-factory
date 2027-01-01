// Headless check of the go/no-go prototype in an iPhone-sized Chromium viewport.
// Usage: bun tools/proto-test.ts [DIST_DIR] [BASE_PATH]
import { Browser } from "./lib/cdp";
import { serveSite } from "./lib/serve";

const dist = process.argv[2] ?? "dist";
const base = process.argv[3] ?? "";
const server = serveSite(dist, base);
const url = `http://localhost:${server.port}${base}/proto/`;
/// Wall time of each phase, printed at the end so slow phases show up in CI logs.
const phases: [string, number][] = [];
let phaseStart = performance.now();
const phase = (name: string) => {
  const now = performance.now();
  phases.push([name, now - phaseStart]);
  phaseStart = now;
};
const browser = await Browser.launch();
phase("launch Chromium");
let failed = false;
const check = (ok: boolean, what: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
  if (!ok) failed = true;
};
const text = (sel: string) => browser.eval<string>(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);
const fps = async () => parseInt(await text(".hud__fps"), 10);

try {
  await browser.goto(url);
  await browser.waitFor(`document.querySelector("#stage") && document.querySelector(".hud__fps")`, 20000, "island mount");
  phase("load page and mount island");
  await browser.waitFor(`parseInt(document.querySelector(".hud__fps").textContent, 10) > 0`, 20000, "first FPS sample");
  phase("first frames and FPS sample");
  check(await browser.eval(`!!document.querySelector("#stage").getContext("webgl2")`), "WebGL2 context");
  check((await browser.eval<string>(`document.querySelector("#stage").dataset.bwGpu ?? ""`)) !== "none", "blood-gpu adapter accepted the canvas");
  const size = await browser.eval<{ w: number; h: number }>(`({ w: document.querySelector("#stage").width, h: document.querySelector("#stage").height })`);
  check(size.w === 390 * 3 && size.h === 844 * 3, `canvas backing store is ${size.w}x${size.h} (viewport x DPR)`);

  await browser.screenshot("target/proto-1k.png");
  check((await text(".hud__stat")).includes("1000"), "starts with 1 000 sprites");
  const fps1k = await fps();
  check(fps1k > 0, `1 000 sprites render (${fps1k} FPS in software GL)`);
  phase("checks at 1k");

  // Touch: one finger drags the camera, two fingers pinch; taps are counted by the island.
  await browser.drag({ x: 195, y: 400 }, { x: 120, y: 300 });
  await browser.pinch({ x: 195, y: 400 }, 80, 200);
  // The HUD is redrawn twice a second, so wait for the tap count instead of sleeping.
  await browser.waitFor(`/taps [3-9]/.test(document.querySelector(".hud").textContent)`, 5000, "tap count in the HUD");
  const taps = await browser.eval<string>(`[...document.querySelectorAll(".hud__stat")].map(e => e.textContent).join("|")`);
  check(/taps [3-9]/.test(taps), `touch input reached Blood (${taps})`);
  phase("touch gestures");

  // Switch to 10 000 sprites with a real touch tap on the button.
  const btn = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".bar__btn")][1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(btn.x, btn.y);
  await browser.waitFor(`document.querySelector(".hud__stat").textContent.includes("10000")`, 5000, "10 000 sprites selected");
  // One full half-second FPS window must pass with 10 000 sprites on screen.
  await Bun.sleep(1100);
  const fps10k = await fps();
  check(fps10k > 0, `10 000 sprites render (${fps10k} FPS in software GL)`);
  await browser.screenshot("target/proto-10k.png");
  const bar = await browser.eval<{ n: number; fits: boolean }>(`(() => { const b = [...document.querySelectorAll(".bar__btn")]; return { n: b.length, fits: b.every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }) }; })()`);
  check(bar.n === 4 && bar.fits, `all ${bar.n} sprite-count buttons fit the 390px viewport`);
  phase("10k tier");

  // The largest tier must render too: 50 000 instances are a 1.2 MB buffer per frame.
  const last = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".bar__btn")][3].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(last.x, last.y);
  await browser.waitFor(`document.querySelector(".hud__stat").textContent.includes("50000")`, 5000, "50 000 sprites selected");
  await Bun.sleep(1100);
  const fps50k = await fps();
  check(fps50k > 0, `50 000 sprites render (${fps50k} FPS in software GL)`);
  phase("50k tier");

  // Local persistence: the count survives a reload.
  check((await browser.eval<string>(`localStorage.getItem("blood-factory.proto.count")`)) === "50000", "count saved to localStorage");
  await browser.goto(url);
  await browser.waitFor(`document.querySelector(".hud__stat")?.textContent.includes("50000")`, 20000, "count restored after reload");
  check(true, "count restored after reload");
  phase("reload and restore");

  check(browser.errors.length === 0, `no console errors${browser.errors.length ? ": " + browser.errors.join(" | ") : ""}`);
  console.log(`MEASURE fps_1k=${fps1k} fps_10k=${fps10k} fps_50k=${fps50k} (headless Chromium, SwiftShader software GL, DPR 3)`);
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
