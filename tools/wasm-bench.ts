// Times the simulation tick inside the WebAssembly build.
//
// The browser module has no clock, so tick cost cannot be measured from inside it. This
// script loads the benchmark module (no imports, like the game) and times its exported
// entry from outside. Bun runs WebAssembly on JavaScriptCore, the engine Safari uses, so
// the numbers are closer to an iPhone's than a native benchmark is. They are still not
// iPhone measurements.
//
// Usage: bun tools/wasm-bench.ts [WASM_FILE] [--quick]
//   --quick  short run for CI: fewer ticks and rounds, 1k and 10k objects only.
// Either way the run fails when a tick at 10 000 objects exceeds the 8 ms budget.
const quick = process.argv.includes("--quick");
const file = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "target/bench.wasm";
const module = new WebAssembly.Module(await Bun.file(file).arrayBuffer());
if (WebAssembly.Module.imports(module).length !== 0) throw new Error("the benchmark module must have no imports");

const TICKS = quick ? 400 : 2000;
const ROUNDS = quick ? 3 : 7;
const SIZES = quick ? [1000, 10000] : [1000, 10000, 50000];
const BUDGET_OBJECTS = 10000;
const BUDGET_MICROS = 8000;

function perTickMicros(objects: number): { median: number; worst: number } {
  const samples: number[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    // A fresh instance per round: each starts from the same state and the same memory.
    const run = new WebAssembly.Instance(module, {}).exports.bf_bench_ticks as (objects: number, ticks: number) => bigint;
    const t0 = performance.now();
    const base = run(objects, 0);
    const t1 = performance.now();
    const full = run(objects, TICKS);
    const t2 = performance.now();
    if (base === 0n || full === base) throw new Error(`benchmark did not run for ${objects} objects`);
    // Both calls build and warm up the same world; the difference is TICKS ticks.
    samples.push((((t2 - t1) - (t1 - t0)) * 1000) / TICKS);
  }
  samples.sort((a, b) => a - b);
  return { median: samples[ROUNDS >> 1], worst: samples[ROUNDS - 1] };
}

console.log(`${file}: ${(Bun.file(file).size / 1024).toFixed(0)} KB, Bun ${Bun.version} (JavaScriptCore), ${TICKS} ticks x ${ROUNDS} rounds`);
console.log("| Objects | Median per tick | Worst round | Share of the 8 ms budget |");
console.log("| ---: | ---: | ---: | ---: |");
let overBudget = false;
for (const objects of SIZES) {
  const { median, worst } = perTickMicros(objects);
  console.log(`| ${objects} | ${median.toFixed(1)} µs | ${worst.toFixed(1)} µs | ${((median / BUDGET_MICROS) * 100).toFixed(2)}% |`);
  if (objects === BUDGET_OBJECTS && worst > BUDGET_MICROS) overBudget = true;
}
if (overBudget) {
  console.log(`FAIL a tick at ${BUDGET_OBJECTS} objects took more than ${BUDGET_MICROS / 1000} ms`);
  process.exit(1);
}
