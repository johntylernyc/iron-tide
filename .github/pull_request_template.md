## What changed

## Release
- Release plan: #<issue> (milestone `X.Y.Z <Name>`), or `needs-plan` while this is a draft
- Base is `release/X.Y.Z` (only `release/*` and `hotfix/*` PRs target `main`)

## Parity checklist (docs/PARITY.md)
- [ ] Rules changes are in `packages/engine` only
- [ ] Colours/fonts come from `packages/design/tokens.json` (`pnpm tokens` run)
- [ ] New mechanic has web, iOS AND Android UI in this PR, or a line was added to the parity list
- [ ] `pnpm parity` passes; scenarios re-recorded only if outcomes changed on purpose (say so here)
- [ ] `node scripts/needs-gates.mjs` output pasted here (`balance:`, `ios:`, `android:`)
- [ ] If `ios: yes`: `scripts/ci-ios.sh --quick` passed (on a Mac, or a linked run of the iOS workflow)
- [ ] If `android: yes`: `pnpm android:test` and `scripts/ci-android.sh --quick` passed
- [ ] Screenshots: web, plus iOS Pro/iPad when `ios: yes` and Android when `android: yes`, attached or in CI artifacts (the release PR carries all four iOS classes and all three Android classes)
