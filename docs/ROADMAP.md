# Roadmap

State of the project, kept current so a new session can pick up from here.
Order of work: prototype, CI, sim, content, render, controls, UI, save, levels, performance,
documentation.

## Done

- [x] Toolchain pinned (Blood 0.0.29, blood-web `98c9d05`) — ADR 1
- [x] Go/no-go prototype: WebGL2 sprites, touch, FPS, storage — ADR 2 (go)
- [x] CI: check, lint, test, build, headless browser test
- [x] GitHub Pages deployment with sub-path support

## Next

- [ ] `content`: typed items, recipes, buildings, levels
- [ ] `sim`: deterministic fixed-step simulation, commands, undo
- [ ] `persistence`: versioned save format with migrations
- [ ] `render`: world rendering over `web.GpuBuffer`
- [ ] `ui`: HUD, build bar, input gestures
- [ ] `app`: game island, autosave, tutorial
- [ ] Levels 1-5 with a replayed-solution test
- [ ] Performance budgets measured and recorded
- [ ] Documentation complete

## How to resume

1. Install the pinned toolchain (README).
2. `blood check --all-errors && blood lint && blood test` must pass on `main`.
3. `bun tools/build.ts --base /blood-factory && bun tools/proto-test.ts dist /blood-factory`.
4. Pick the first unchecked item above. One feature branch and one small pull request per
   item; update this file, `CHANGELOG.md` and the affected docs in the same pull request.
