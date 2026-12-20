# Iron Tide: standing rules

Iron Tide is an original WWII grand-strategy board game (web + iOS). Do not copy other war games' names, art or rules text.
Workflow details: [CONTRIBUTING.md](CONTRIBUTING.md). Parity list: [docs/PARITY.md](docs/PARITY.md).

## Cross-platform parity (web + iOS)

1. One rules engine (`packages/engine`) is the single source of truth. Rule or mechanic changes never go in UI layers.
2. Shared design tokens (`packages/design/tokens.json`, built with `pnpm tokens`) feed both platforms. Same look everywhere; layouts and gestures are native to each device (browser, iPhone, iPad, foldable iPhone).
3. Shared recorded scenarios (`packages/scenarios`) must replay identically on web and iOS. A mismatch fails CI.
4. Every new mechanic ships with web and iOS UI in the same change, or is logged in `docs/PARITY.md`, which must be clear before a release. Web CI (Linux) runs the shared parity checks; the iOS gate is the simulator check `scripts/ci-ios.sh`, needed only when a change reaches the iOS app (`node scripts/needs-gates.mjs` says `ios: yes`). Feature PRs pass `--quick` (iPhone Pro and iPad; a Mac, or the manual iOS workflow on GitHub). The release commit passes the full run on the Mac: iPhone Duo (folded and open), Pro, Pro Max and iPad, with their screenshots.
5. Prototype gameplay on web first; bring iOS to match in the same cycle.

## Every PR

- Never commit licensed or paid art (models, textures) to this public repo. It lives in the private `iron-tide-assets` repo; run `pnpm assets:fetch` before building, and keep a free fallback (see CONTRIBUTING.md).
- Keep `pnpm parity` green.
- After engine, bridge or map changes, run `pnpm ios:assets` and commit the Generated output.
- Balance: Axis wins 50–55% of bot games. Run `node packages/balance/cli.mjs run` (packages/balance/README.md) only after a gameplay change: rules, setup, map or bot. `node scripts/needs-gates.mjs` says whether a change needs it (CONTRIBUTING.md, "Which gates a change needs").
- Git author/committer email: services@johntyler.nyc.

## Release plans

Every change ships in a release that has a plan issue (label `release-plan`) and a milestone. Full flow: CONTRIBUTING.md, "Release plans"; use the `release-plan` skill.
- Before starting work, find its plan issue and follow its scope and order. Don't start a release that its plan says waits for another.
- Work begun before a plan exists stays a draft PR labelled `needs-plan`, linked to its issue. Propose a plan (or an addition to one) and wait for John to approve it.
- Feature PRs target `release/<version>` and carry that milestone. Only `release/*` or `hotfix/*` merges into `main`, and only with John's approval.
- Keep the plan issue current: tick its checkboxes, and comment when scope or order changes.

## iOS

Landscape-only on all devices. Folded foldable gets its own compact layout; unfolded behaves like the iPad app and respects the sidebar.

## Deploy after every merge to main

1. Republish the preview artifact from main.
2. `git pull` main in `~/AA1942` so localhost updates.
3. Rebuild and install iOS dev builds on the iPhone Duo (and the iPad once paired) over Wi-Fi, via the Mac Remote Control thread. Never install an Xcode build on the iPhone 14 Pro Max: it stays on the TestFlight build for online games.
