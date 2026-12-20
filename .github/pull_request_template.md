## What changed

## Release
- Release plan: #<issue> (milestone `X.Y.Z <Name>`), or `needs-plan` while this is a draft
- Base is `release/X.Y.Z` (only `release/*` and `hotfix/*` PRs target `main`)

## Parity checklist (docs/PARITY.md)
- [ ] Rules changes are in `packages/engine` only
- [ ] Colours/fonts come from `packages/design/tokens.json` (`pnpm tokens` run)
- [ ] New mechanic has web AND iOS UI in this PR, or a line was added to the parity list
- [ ] `pnpm parity` passes; scenarios re-recorded only if outcomes changed on purpose (say so here)
- [ ] `node scripts/needs-gates.mjs` output pasted here (`balance:` and `ios:`)
- [ ] If `ios: yes`: `scripts/ci-ios.sh --quick` passed (on a Mac, or a linked run of the iOS workflow)
- [ ] Screenshots: web, plus iOS Pro and iPad when `ios: yes`, attached or in CI artifacts (the release PR carries all four iOS classes)
