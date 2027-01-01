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

const text = (browser: Suite["browser"], sel: string) =>
  browser.eval<string>(`document.querySelector(${JSON.stringify(sel)})?.textContent ?? ""`);

export async function testGame({ browser, url, check, phase }: Suite) {
  await browser.goto(url("/"));
  await browser.waitFor(`!!document.querySelector("#stage")`, 20000, "game island mount");
  // The first frames create the WebGL context and size the canvas.
  await browser.waitFor(`document.querySelector("#stage").width === 390 * 3`, 20000, "game canvas sized to the viewport");
  const size = await browser.eval<{ w: number; h: number }>(`({ w: document.querySelector("#stage").width, h: document.querySelector("#stage").height })`);
  check(size.w === 390 * 3 && size.h === 844 * 3, `game: canvas backing store is ${size.w}x${size.h} (viewport x DPR)`);
  check((await browser.eval<string>(`document.querySelector("#stage").dataset.bwGpu ?? ""`)) !== "none", "game: WebGL2 is available");
  await Bun.sleep(300);
  await browser.screenshot("target/game.png");
  // A new player is shown the tutorial: read it through.
  await browser.waitFor(`!!document.querySelector(".tutorial")`, 5000, "tutorial for a new player");
  const cards = await browser.eval<string>(`document.querySelector(".tutorial__count").textContent`);
  for (let i = 0; i < 4; i++) {
    const next = await browser.eval<{ x: number; y: number }>(`(() => { const r = document.querySelector(".tutorial button").getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    await browser.tap(next.x, next.y);
    await Bun.sleep(60);
  }
  await browser.waitFor(`!document.querySelector(".tutorial")`, 5000, "tutorial closes after its last card");
  check(cards === "1 / 4", "game: a new player reads the four tutorial cards");
  const colours = await distinctColours(browser);
  check(colours > 8, `game: the map is drawn (${colours} distinct colours on screen)`);

  // Build with real touch events: pick the conveyor, drag a line across the top of the map.
  const plates = async () => parseInt(await text(browser, ".chip__count"), 10);
  const button = (label: string) =>
    browser.eval<{ x: number; y: number }>(`(() => { const b = [...document.querySelectorAll(".dock button")].find(e => e.textContent.includes(${JSON.stringify(label)})); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  const start = await plates();
  check(start === 100, `game: a new game starts with ${start} iron plates`);
  check((await text(browser, ".goal__title")).includes("Level 1"), "game: the first objective is shown");
  check((await text(browser, ".goal__count")) === "0/20", "game: the objective shows its progress");
  const fits = await browser.eval<boolean>(`[...document.querySelectorAll(".dock button")].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 44; })`);
  check(fits, "game: every HUD button fits the 390px viewport and is at least 44px tall");
  const conveyor = await button("Conveyor");
  await browser.tap(conveyor.x, conveyor.y);
  await browser.drag({ x: 40, y: 300 }, { x: 40 + 32 * 5, y: 300 }, 12);
  await browser.waitFor(`parseInt(document.querySelector(".chip__count").textContent, 10) < 100`, 5000, "conveyors paid for");
  const after = await plates();
  check(after === 94, `game: dragging across six tiles built six conveyors (${100 - after} plates spent)`);
  await browser.screenshot("target/game-built.png");

  // Undo takes the whole line back.
  const undo = await button("Undo");
  await browser.tap(undo.x, undo.y);
  await browser.waitFor(`parseInt(document.querySelector(".chip__count").textContent, 10) === 100`, 5000, "undo refunds the line");
  check(true, "game: one undo removes the whole line");

  // A refused edit tells the player why: a storage, then a furnace on the same tile. (The
  // map is random, so the test must not depend on where the deposits are.)
  const storage = await button("Storage");
  await browser.tap(storage.x, storage.y);
  await browser.tap(40, 300);
  await browser.waitFor(`parseInt(document.querySelector(".chip__count").textContent, 10) === 92`, 5000, "storage placed");
  const furnace = await button("Furnace");
  await browser.tap(furnace.x, furnace.y);
  await browser.tap(40, 300);
  await browser.waitFor(`document.querySelector(".notice")?.textContent.includes("already a building")`, 5000, "notice for an occupied tile");
  check(true, "game: a refused edit shows a notice");

  // Two fingers zoom; nothing may be built by it.
  await browser.pinch({ x: 195, y: 300 }, 80, 220);
  check((await plates()) === 92, "game: pinching builds nothing");

  // Pause and speed.
  const pause = await button("Pause");
  await browser.tap(pause.x, pause.y);
  await browser.waitFor(`[...document.querySelectorAll(".dock button")].some(e => e.textContent === "Play")`, 5000, "paused");
  const speed = await button("x1");
  await browser.tap(speed.x, speed.y);
  await browser.waitFor(`[...document.querySelectorAll(".dock button")].some(e => e.textContent === "x2")`, 5000, "speed x2");
  check(true, "game: pause and speed buttons respond");
  await browser.screenshot("target/game-hud.png");

  // Saving: an edit is written to localStorage at once, and a reload continues the game.
  await browser.tap(conveyor.x, conveyor.y);
  await browser.drag({ x: 60, y: 400 }, { x: 60, y: 480 }, 8);
  await browser.waitFor(`(localStorage.getItem("blood-factory.save") ?? "").includes('"cells":[[')`, 5000, "the edit is saved");
  const spent = 100 - (await plates());
  check(spent > 0, `game: the edit was saved to localStorage (${spent} conveyors)`);
  await browser.goto(url("/"));
  await browser.waitFor(`!!document.querySelector(".chip__count") && parseInt(document.querySelector(".chip__count").textContent, 10) === ${100 - spent}`, 20000, "the saved game is restored after a reload");
  check(true, "game: a reload continues the saved game");
  check(!(await browser.eval<boolean>(`!!document.querySelector(".tutorial")`)), "game: a returning player is not shown the tutorial");

  // Export and import as text, through the menu.
  const saved = await plates();
  const menu = await button("\u2630");
  await browser.tap(menu.x, menu.y);
  await browser.waitFor(`!!document.querySelector(".menu")`, 5000, "menu opens");
  const exported = await browser.eval<string>(`document.querySelector(".menu textarea").value`);
  check(exported.startsWith('{"format":"blood-factory-save"'), `game: the menu shows the save as text (${exported.length} characters)`);
  const close = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".menu button")].at(-1).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(close.x, close.y);
  await browser.waitFor(`!document.querySelector(".menu")`, 5000, "menu closes");
  // Change the game, then paste the exported text back.
  const conveyorAgain = await button("Conveyor");
  await browser.tap(conveyorAgain.x, conveyorAgain.y);
  await browser.tap(200, 560);
  await browser.waitFor(`parseInt(document.querySelector(".chip__count").textContent, 10) === ${saved - 1}`, 5000, "one more conveyor");
  await browser.tap(menu.x, menu.y);
  await browser.waitFor(`document.querySelectorAll(".menu textarea").length === 2`, 5000, "menu opens again");
  const box = await browser.eval<{ x: number; y: number }>(`(() => { const r = document.querySelectorAll(".menu textarea")[1].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(box.x, box.y);
  await browser.send("Input.insertText", { text: exported });
  const load = await browser.eval<{ x: number; y: number }>(`(() => { const r = [...document.querySelectorAll(".menu button")].find(e => e.textContent.includes("Load")).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(load.x, load.y);
  await browser.waitFor(`!document.querySelector(".menu") && parseInt(document.querySelector(".chip__count").textContent, 10) === ${saved}`, 5000, "the pasted save is loaded");
  check(true, "game: a pasted save replaces the game");

  // Debug overlay: frame rate, frame time, buildings and sprites.
  await browser.tap(menu.x, menu.y);
  await browser.waitFor(`!!document.querySelector(".menu")`, 5000, "menu opens for debug");
  const debug = await browser.eval<{ x: number; y: number }>(`(() => { const b = [...document.querySelectorAll(".menu button")].find(e => e.textContent.includes("Debug")); b.scrollIntoView(); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await browser.tap(debug.x, debug.y);
  await browser.waitFor(`/\\d+ FPS/.test(document.querySelector(".debug")?.textContent ?? "") && /frame \\d/.test(document.querySelector(".debug").textContent)`, 8000, "debug overlay with a measured frame time");
  const overlay = await text(browser, ".debug");
  check(/buildings/.test(overlay) && /sprites/.test(overlay), `game: the debug overlay shows its numbers (${overlay.replace(/\s+/g, " ")})`);
  await browser.screenshot("target/game-debug.png");
  phase("game page");
}
