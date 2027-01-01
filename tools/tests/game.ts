// The game at /: the island mounts and draws the map.
import type { Suite } from "../browser-test";

/// Counts distinct colours in the WebGL canvas. The drawing buffer is cleared once a frame
/// has been shown, so the pixels are read inside an animation-frame callback, which runs
/// after the island's own callback for that frame.
export function distinctColours(browser: Suite["browser"]): Promise<number> {
  return browser.eval<number>(`new Promise((resolve) => requestAnimationFrame(() => {
    const c = document.querySelector("#stage");
    const gl = c.getContext("webgl2");
    const px = new Uint8Array(c.width * c.height * 4);
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const seen = new Set();
    for (let i = 0; i < px.length; i += 4 * 7) seen.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    resolve(seen.size);
  }))`);
}

export async function testGame({ browser, url, check, phase }: Suite) {
  await browser.goto(url("/"));
  await browser.waitFor(`document.querySelector("#stage")`, 20000, "game island mount");
  // The first frames create the WebGL context and size the canvas.
  await browser.waitFor(`document.querySelector("#stage").width === 390 * 3`, 20000, "game canvas sized to the viewport");
  const size = await browser.eval<{ w: number; h: number }>(`({ w: document.querySelector("#stage").width, h: document.querySelector("#stage").height })`);
  check(size.w === 390 * 3 && size.h === 844 * 3, `game: canvas backing store is ${size.w}x${size.h} (viewport x DPR)`);
  check((await browser.eval<string>(`document.querySelector("#stage").dataset.bwGpu ?? ""`)) !== "none", "game: WebGL2 is available");
  await Bun.sleep(300);
  await browser.screenshot("target/game.png");
  const colours = await distinctColours(browser);
  check(colours > 8, `game: the map is drawn (${colours} distinct colours on screen)`);
  phase("game page");
}
