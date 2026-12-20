---
name: Release plan
about: One issue per release. Scope, merge order and gates. Needs a milestone of the same version.
title: "X.Y.Z release plan: <one-line goal>"
labels: release-plan
---

## X.Y.Z: <goal>

**Status:** planned. **Owner:** @<who does the work>. **Approvals:** @johntylernyc.
**Milestone:** `X.Y.Z <Name>`. **Branch:** `release/X.Y.Z` from `main`. **After:** <previous release>. **Before:** <next>.

### Why

### Scope
Only what is listed here goes in this release. Anything else waits for its own plan.

| PR / issue | What |
|---|---|
| # |  |

### Out of scope

### 1. Work
- [ ]

### 2. Release
- [ ] Branch `release/X.Y.Z` from main; merge the scope PRs into it, in the order above
- [ ] Version commit: `MARKETING_VERSION`, a `## X.Y.Z` section in `docs/RELEASE.md` (compatibility, migrations)
- [ ] Gates on the release commit: `node scripts/needs-gates.mjs` (paste its output), `pnpm parity`, web build, Docker build; `scripts/ci-ios.sh --release` (four device classes) **only if** it says `ios: yes`, otherwise "no iOS change" and the reason (and no TestFlight build); a balance run **only if** it says `balance: yes`, otherwise "no gameplay change" and the reason
- [ ] `docs/PARITY.md` has no open gaps that aren't accepted
- [ ] Staging checks:
- [ ] One PR from `release/X.Y.Z` to `main` (@johntylernyc approves); production health
- [ ] Internal TestFlight X.Y.Z
- [ ] Post-merge deploy steps from CLAUDE.md
- [ ] Close the scope PRs with a pointer to the release PR; close the milestone

### Open questions
