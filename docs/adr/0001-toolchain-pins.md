# 1. Pin Blood 0.0.29 and one blood-web commit

Date: 2026-12-31. Status: accepted.

## Context

Blood is pre-alpha with no backward compatibility, and blood-web tracks one Blood release at a
time. An unpinned build would break whenever either moves.

## Decision

- **Blood 0.0.29**, the latest stable release and the one blood-web's `workspace.blood` pins.
  It is pinned in three places that must agree: `toolchain` in `workspace.blood`, the
  `setup-blood` CI action (which also pins the archive's SHA-256), and the README.
  CI fails if the action and `workspace.blood` disagree.
- **blood-web `98c9d05c78384852852ad37d87c95b8115143d75`** (head of `dev` on 2026-12-31),
  as `.Git { rev }` dependencies on `pkg/web` and `pkg/web/build`. `package.lock` records the
  content hashes.
- **`blood-gpu.min.js` is vendored** from that same commit, unmodified, because `web.runtime`
  embeds only the core runtime bundles. `packages/tools` checks its SHA-256 before every build.

## Consequences

Builds are reproducible. Updating is a deliberate change that touches all pins together;
`docs/CONTRIBUTING.md` lists the steps.
