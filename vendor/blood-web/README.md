# Vendored blood-web runtime files

`blood-gpu.min.js` is blood-web's optional WebGL2 adapter (`js/blood-gpu.min.js`), copied
unmodified from the pinned commit. It is vendored because `web.runtime` embeds only the core
bundles and blood-web's README says optional adapters are "copied from `js/` at the same
commit when used".

| File | Source | SHA-256 |
| --- | --- | --- |
| `blood-gpu.min.js` | `anomalyco/blood-web@98c9d05c78384852852ad37d87c95b8115143d75:js/blood-gpu.min.js` | `5e7b269369fcbdc30424961f2622d3a1d42ec6fd5bc02b95a0c70a92035c5050` |

`tools/build.ts` refuses to build when the hash differs. To update it, follow
"Updating Blood and blood-web" in `docs/CONTRIBUTING.md`.

blood-web is MIT licensed; see `LICENSE` in this directory.
