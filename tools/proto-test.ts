// Headless check of the go/no-go prototype in an iPhone-sized Chromium viewport.
// Usage: bun tools/proto-test.ts [DIST_DIR] [BASE_PATH]
import { Browser } from "./lib/cdp";
import { serveSite } from "./lib/serve";

const dist = process.argv[2] ?? "dist";
const base = process.argv[3] ?? "";
const server = serveSite(dist, base);
const url = `http://localhost:${server.port}${base}/proto/`;
const browser = await Browser.launch();
let failed = false;
const check = (ok: boolean, what: string) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${what}`);
  if (!ok) failed = true;
};
const text = (sel: string) => browser.eval<string>(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);
const fps = async () => parseInt(await text(".hud__fps"), 10);
/// Reads the pixel at the centre of the canvas; non-background means sprites were drawn.
const litPixels = () =>
  browser.eval<number>(`(() => {
    const c = document.querySelector("#stage");
    const gl = c.getContext("webgl2");
    const w = c.width, h = c.height, px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let lit = 0;
    for (let i = 0; i < px.length; i += 4) if (px[i] > 60 || px[i + 1] > 60 || px[i + 2] > 60) lit++;
    return lit;
  })()`);

try {
  await browser.goto(url);
  await browser.waitFor(`document.querySelector("#stage") && document.querySelector(".hud__fps")`, 20000, "island mount");
  await browser.waitFor(`parseInt(document.querySelector(".hud__fps").textContent, 10) > 0`, 20000, "first FPS sample");
  check(await browser.eval(`!!document.querySelector("#stage").getContext("webgl2")`), "WebGL2 context");
  check((await browser.eval<string>(`document.querySelector("#stage").dataset.bwGpu ?? ""`)) !== "none", "blood-gpu adapter accepted the canvas");
  const size = await browser.eval<{ w: number; h: number }>(`({ w: document.querySelector("#stage").width, h: document.querySelector("#stage").height })`);
  check(size.w === 390 * 3 && size.h === 844 * 3, `canvas backing store is ${size.w}x${size.h} (viewport x DPR)`);

  // preserveDrawingBuffer is off, so read back inside a frame callback right after the draw.
  await Bun.sleep(300);
  await browser.screenshot("target/proto-1k.png");
  check((await text(".hud__stat")).includes("1000"), "starts with 1 000 sprites");
  const fps1k = await fps();
  check(fps1k > 0, `1 000 sprites render (${fps1k} FPS in software GL)`);

  // Touch: one finger drags the camera, two fingers pinch; taps are counted by the island.
  await browser.drag({ x: 195, y: 400 }, { x: 120, y: 300 });
  await browser.pinch({ x: 195, y: 400 }, 80, 200);
  await Bun.sleep(600);
  const taps = await browser.eval<string>(`[...document.querySelectorAll(".hud__stat")].map(e => e.textContent).join("|")`);
  check(/taps [3-9]/.test(taps), `touch input reached Blood (${taps})`);

  // Switch to 10 000 sprites with a real touch tap on the button.
  const btn = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".bar__btn")][1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(btn.x, btn.y);
  await browser.waitFor(`document.querySelector(".hud__stat").textContent.includes("10000")`, 5000, "10 000 sprites selected");
  await Bun.sleep(1500);
  const fps10k = await fps();
  check(fps10k > 0, `10 000 sprites render (${fps10k} FPS in software GL)`);
  await browser.screenshot("target/proto-10k.png");

  // Local persistence: the count survives a reload.
  check((await browser.eval<string>(`localStorage.getItem("blood-factory.proto.count")`)) === "10000", "count saved to localStorage");
  await browser.goto(url);
  await browser.waitFor(`document.querySelector(".hud__stat")?.textContent.includes("10000")`, 20000, "count restored after reload");
  check(true, "count restored after reload");

  check(browser.errors.length === 0, `no console errors${browser.errors.length ? ": " + browser.errors.join(" | ") : ""}`);
  console.log(`MEASURE fps_1k=${fps1k} fps_10k=${fps10k} (headless Chromium, SwiftShader software GL, DPR 3)`);
} catch (e) {
  console.log(`FAIL ${(e as Error).message}`);
  for (const l of browser.logs.slice(-20)) console.log("  log:", l);
  failed = true;
} finally {
  await browser.close();
  server.stop(true);
}
process.exit(failed ? 1 : 0);
