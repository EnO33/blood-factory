// Minimal Chrome DevTools Protocol client: launches a headless Chromium and drives one page.
// Tooling only (no npm dependencies), so the repository needs nothing but Bun and a Chromium.
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CANDIDATES = [
  process.env.CHROME_BIN,
  "/opt/pw-browsers/chromium",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

export function findChrome(): string {
  for (const c of CANDIDATES) if (c && existsSync(c)) return c;
  throw new Error("no Chromium found; set CHROME_BIN");
}

export type Device = { width: number; height: number; dpr: number; userAgent: string };

/// iPhone 14 logical viewport. This is Chromium emulating the viewport, touch and user agent;
/// it is not Safari and proves nothing about a real iPhone.
export const IPHONE: Device = {
  width: 390,
  height: 844,
  dpr: 3,
  userAgent:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
};

export class Browser {
  private ws!: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  private sessionId = "";
  private targetId = "";
  private device: Device = IPHONE;
  private proc!: ReturnType<typeof Bun.spawn>;
  private profile = "";
  readonly logs: string[] = [];
  readonly errors: string[] = [];
  private startupLog = "";

  static async launch(device: Device = IPHONE): Promise<Browser> {
    const b = new Browser();
    b.profile = mkdtempSync(join(tmpdir(), "bf-chrome-"));
    b.proc = Bun.spawn(
      [
        findChrome(),
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu-sandbox",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
        "--ignore-gpu-blocklist",
        "--hide-scrollbars",
        // Skip first-run work and background network services: they delay start-up and the
        // test only ever talks to localhost.
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-component-update",
        "--disable-sync",
        "--disable-default-apps",
        "--metrics-recording-only",
        "--remote-debugging-port=0",
        `--user-data-dir=${b.profile}`,
        "about:blank",
      ],
      { stderr: "pipe", stdout: "ignore" },
    );
    const t0 = performance.now();
    const url = await b.readEndpoint();
    const t1 = performance.now();
    b.ws = new WebSocket(url);
    await new Promise<void>((resolve, reject) => {
      b.ws.onopen = () => resolve();
      b.ws.onerror = () => reject(new Error("cannot connect to Chromium"));
    });
    b.ws.onmessage = (ev) => b.onMessage(JSON.parse(String(ev.data)));
    b.device = device;
    await b.newTab();
    // A slow launch is almost always the browser process itself; say which part it was.
    const t2 = performance.now();
    if (t2 - t0 > 2000) {
      console.log(`SLOW LAUNCH endpoint after ${((t1 - t0) / 1000).toFixed(1)}s, page ready after ${((t2 - t1) / 1000).toFixed(1)}s more`);
      console.log(b.startupLog.trim().split("\n").map((l) => "  chromium: " + l).join("\n"));
    }
    return b;
  }

  /// Opens a fresh tab with the device emulation and makes it the current page, closing the
  /// previous one. Each test suite starts in its own tab: in headless Chromium a two-finger
  /// gesture on one page can leave the synthetic touch input dead on the next page of the
  /// same tab.
  async newTab() {
    const previous = this.targetId;
    const { targetId } = await this.send("Target.createTarget", { url: "about:blank" }, false);
    const { sessionId } = await this.send("Target.attachToTarget", { targetId, flatten: true }, false);
    this.targetId = targetId;
    this.sessionId = sessionId;
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Emulation.setDeviceMetricsOverride", {
      width: this.device.width,
      height: this.device.height,
      deviceScaleFactor: this.device.dpr,
      mobile: true,
    });
    await this.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await this.send("Emulation.setUserAgentOverride", { userAgent: this.device.userAgent });
    if (previous) await this.send("Target.closeTarget", { targetId: previous }, false);
  }

  private async readEndpoint(): Promise<string> {
    const reader = (this.proc.stderr as ReadableStream<Uint8Array>).getReader();
    const dec = new TextDecoder();
    let buf = "";
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value);
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) {
        reader.releaseLock();
        this.startupLog = buf;
        return m[1];
      }
    }
    throw new Error("Chromium did not report a DevTools endpoint:\n" + buf);
  }

  private onMessage(msg: any) {
    if (msg.id && this.pending.has(msg.id)) {
      const p = this.pending.get(msg.id)!;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(`${msg.error.message}`));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method === "Runtime.consoleAPICalled") {
      const text = msg.params.args.map((a: any) => a.value ?? a.description ?? "").join(" ");
      this.logs.push(`${msg.params.type}: ${text}`);
      if (msg.params.type === "error") this.errors.push(text);
    } else if (msg.method === "Runtime.exceptionThrown") {
      const d = msg.params.exceptionDetails;
      this.errors.push(d.exception?.description ?? d.text);
    }
  }

  send(method: string, params: object = {}, inSession = true): Promise<any> {
    const id = this.nextId++;
    const msg: any = { id, method, params };
    if (inSession) msg.sessionId = this.sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify(msg));
    });
  }

  async goto(url: string) {
    await this.send("Page.navigate", { url });
  }

  /// Evaluates a JS expression in the page and returns its JSON value.
  async eval<T = any>(expression: string): Promise<T> {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value as T;
  }

  /// Polls `expression` until it is truthy.
  async waitFor(expression: string, timeoutMs = 15000, what = expression): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (await this.eval(expression).catch(() => false)) return;
      await Bun.sleep(50);
    }
    throw new Error(`timed out waiting for: ${what}`);
  }

  async touch(type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number; id?: number }[]) {
    await this.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((p) => ({ x: p.x, y: p.y, id: p.id ?? 0, radiusX: 1, radiusY: 1, force: 1 })),
    });
  }

  async tap(x: number, y: number) {
    await this.touch("touchStart", [{ x, y }]);
    await Bun.sleep(30);
    await this.touch("touchEnd", []);
    await Bun.sleep(30);
  }

  /// Drags one finger along a straight line.
  async drag(from: { x: number; y: number }, to: { x: number; y: number }, steps = 8) {
    await this.touch("touchStart", [from]);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      await this.touch("touchMove", [{ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }]);
      await Bun.sleep(16);
    }
    await this.touch("touchEnd", []);
    await Bun.sleep(30);
  }

  /// Two fingers moving apart (scale > 1) or together (scale < 1) around `center`.
  async pinch(center: { x: number; y: number }, startGap: number, endGap: number, steps = 8) {
    const at = (gap: number) => [
      { x: center.x - gap / 2, y: center.y, id: 0 },
      { x: center.x + gap / 2, y: center.y, id: 1 },
    ];
    await this.touch("touchStart", at(startGap));
    for (let i = 1; i <= steps; i++) {
      await this.touch("touchMove", at(startGap + ((endGap - startGap) * i) / steps));
      await Bun.sleep(16);
    }
    await this.touch("touchEnd", []);
    await Bun.sleep(30);
  }

  async screenshot(path: string) {
    const { data } = await this.send("Page.captureScreenshot", { format: "png" });
    await Bun.write(path, Buffer.from(data, "base64"));
  }

  async close() {
    try {
      await this.send("Browser.close", {}, false);
    } catch {}
    this.proc.kill();
    await this.proc.exited;
    rmSync(this.profile, { recursive: true, force: true });
  }
}
