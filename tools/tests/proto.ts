// The rendering prototype at /proto/: WebGL2, touch input and local storage.
import type { Suite } from "../browser-test";

export async function testProto({ browser, url, check, phase }: Suite) {
  const text = (sel: string) => browser.eval<string>(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);
  await browser.eval(`localStorage.removeItem("blood-factory.proto.count")`).catch(() => {});
  await browser.goto(url("/proto/"));
  await browser.waitFor(`!!document.querySelector("#stage") && !!document.querySelector(".hud__fps")`, 20000, "prototype island mount");
  await browser.waitFor(`parseInt(document.querySelector(".hud__fps").textContent, 10) > 0`, 20000, "prototype first FPS sample");
  check(await browser.eval(`!!document.querySelector("#stage").getContext("webgl2")`), "prototype: WebGL2 context");
  check((await browser.eval<string>(`document.querySelector("#stage").dataset.bwGpu ?? ""`)) !== "none", "prototype: blood-gpu adapter accepted the canvas");
  const size = await browser.eval<{ w: number; h: number }>(`({ w: document.querySelector("#stage").width, h: document.querySelector("#stage").height })`);
  check(size.w === 390 * 3 && size.h === 844 * 3, `prototype: canvas backing store is ${size.w}x${size.h} (viewport x DPR)`);
  await browser.screenshot("target/proto-1k.png");
  check((await text(".hud__stat")).includes("1000"), "prototype: starts with 1 000 sprites");

  // Touch: one finger drags the camera, two fingers pinch; taps are counted by the island.
  await browser.drag({ x: 195, y: 400 }, { x: 120, y: 300 });
  await browser.pinch({ x: 195, y: 400 }, 80, 200);
  // The HUD is redrawn twice a second, so wait for the tap count instead of sleeping.
  await browser.waitFor(`/taps [3-9]/.test(document.querySelector(".hud").textContent)`, 5000, "tap count in the HUD");
  check(true, "prototype: touch input reached Blood");

  // Switch to 10 000 sprites with a real touch tap on the button.
  const btn = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".bar__btn")][1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(btn.x, btn.y);
  await browser.waitFor(`document.querySelector(".hud__stat").textContent.includes("10000")`, 5000, "10 000 sprites selected");
  check(true, "prototype: 10 000 sprites selected by a touch tap");
  const bar = await browser.eval<{ n: number; fits: boolean }>(`(() => { const b = [...document.querySelectorAll(".bar__btn")]; return { n: b.length, fits: b.every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }) }; })()`);
  check(bar.n === 4 && bar.fits, `prototype: all ${bar.n} sprite-count buttons fit the 390px viewport`);

  // Local persistence: the count survives a reload.
  check((await browser.eval<string>(`localStorage.getItem("blood-factory.proto.count")`)) === "10000", "prototype: count saved to localStorage");
  await browser.goto(url("/proto/"));
  await browser.waitFor(`document.querySelector(".hud__stat")?.textContent.includes("10000")`, 20000, "count restored after reload");
  check(true, "prototype: count restored after reload");
  phase("prototype page");
}
