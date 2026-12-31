// Builds every WASM island and the static site.
// Usage: bun tools/build.ts [--out DIR] [--base /sub-path]
//   --out   output directory (default: dist)
//   --base  sub-path the site is served from, e.g. /blood-factory on GitHub Pages
import { mkdirSync } from "node:fs";

/// WASM islands: Blood entry point -> file under target/.
const ISLANDS: [entry: string, file: string][] = [["factory.proto.bw_call", "proto.wasm"]];
const WASM_FLAGS = ["--emit", "cdylib", "--target", "wasm32-unknown-unknown", "--opt", "z", "--lto", "full"];

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};
const out = arg("--out", "dist");
const base = arg("--base", "");
const blood = process.env.BLOOD_BIN ?? "blood";

function run(cmd: string[]) {
  console.log("$ " + cmd.join(" "));
  const r = Bun.spawnSync(cmd, { stdout: "inherit", stderr: "inherit" });
  if (r.exitCode !== 0) process.exit(r.exitCode ?? 1);
}

/// The WebGL2 adapter is blood-web's own runtime file, vendored unmodified because
/// `web.runtime` does not embed the optional adapters. See vendor/blood-web/README.md.
const GPU_ADAPTER = "vendor/blood-web/blood-gpu.min.js";
const GPU_ADAPTER_SHA256 = "5e7b269369fcbdc30424961f2622d3a1d42ec6fd5bc02b95a0c70a92035c5050";
const digest = new Bun.CryptoHasher("sha256").update(await Bun.file(GPU_ADAPTER).arrayBuffer()).digest("hex");
if (digest !== GPU_ADAPTER_SHA256) {
  console.error(`${GPU_ADAPTER} does not match the pinned blood-web commit (sha256 ${digest})`);
  process.exit(1);
}

mkdirSync("target", { recursive: true });
for (const [entry, file] of ISLANDS) run([blood, "build", entry, "-o", `target/${file}`, ...WASM_FLAGS]);
run([blood, "build", "factory.site.main", "-o", "target/site"]);
run(["./target/site", out, base]);
