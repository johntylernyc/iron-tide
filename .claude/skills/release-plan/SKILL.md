---
name: release-plan
description: Iron Tide release-plan procedure. Use before starting any feature, fix or PR in this repo, when asked to plan or batch work into a release, when opening, retargeting or merging a PR, or when a PR's release-plan check fails.
---

# Release plans in Iron Tide

The rules are in CONTRIBUTING.md, "Release plans". This skill is the order of operations. Repo: `johntylernyc/iron-tide`.

## 1. Find the release before writing code

    gh issue list --label release-plan --state open
    gh api 'repos/johntylernyc/iron-tide/milestones?state=open' --jq '.[] | "\(.title)  open=\(.open_issues)"'

- If the work is in a plan's Scope, follow that plan's order and "starts after" line. If the plan says it waits for an
  earlier release that hasn't landed, stop and say so.
- If it is in no plan, it is **early work**: go on to step 2. Don't add it to a plan's scope yourself.

## 2. Early work (no plan yet)

- Open the PR as a **draft**, label it `needs-plan`, and link the issue it serves (open one if none exists; it gets
  `needs-plan` automatically).
- Propose the release to John: which plan it joins, or a new plan using `.github/ISSUE_TEMPLATE/release-plan.md`.
  Ask before you file a plan issue or a milestone, or change a plan's scope. Those are John's decisions.

## 3. Filing a plan (after John says yes)

    gh api repos/johntylernyc/iron-tide/milestones -f title="X.Y.Z <Name>" -f description="<goal>. Tracking issue holds the plan."
    gh issue create --label release-plan --milestone "X.Y.Z <Name>" --title "X.Y.Z release plan: <goal>" --body-file <file>

Then for every scope item: `gh pr edit <n> --milestone "X.Y.Z <Name>" --remove-label needs-plan` (and the same for
issues with `gh issue edit`).

## 4. Doing the release

- `git switch -c release/X.Y.Z origin/main && git push -u origin release/X.Y.Z`. Retarget the scope PRs:
  `gh pr edit <n> --base release/X.Y.Z`. Merge them in the plan's order.
- Run `node scripts/needs-gates.mjs` on the release branch first, then the gates on the release commit: parity, web
  build, Docker build, and
  - `scripts/ci-ios.sh --release` (iPhone Duo folded and open, Pro, Pro Max, iPad) only when it says `ios: yes`;
    otherwise write "no iOS change" and the reason, and skip the TestFlight build;
  - a balance run only when it says `balance: yes` (rules, setup, map or bot); otherwise write "no gameplay change"
    and the reason.
  Feature PRs into the release branch need only `scripts/ci-ios.sh --quick` when their own `ios:` line is yes.
- Open one PR `release/X.Y.Z` → `main`, with the same milestone. It needs John's approval. A PR from John's account
  can't be approved by him, so it merges with `gh pr merge --admin`. Ask John for that PR each time, even though your
  token can bypass the branch rules. Never push to `main` directly.
- After the merge: run the deploy steps in CLAUDE.md, close the scope PRs with a pointer to the release PR, tick the
  plan, and close the plan issue and the milestone.

## 5. When the `release-plan` check fails

Read the error. It is one of: no milestone (set one, or convert the PR back to a draft), a milestone with no plan issue
(go back to step 2), a feature branch targeting `main` (retarget to `release/<version>`), or a milestone that doesn't
match the release branch. Use `no-release` only for CI, docs or process changes, and say so in the PR.

## Keep the plan current

Tick checkboxes as gates pass. Comment on the plan issue when scope, order or a decision changes, naming who decided.
