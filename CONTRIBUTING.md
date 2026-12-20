# Working on Iron Tide

Setup: `pnpm install`. Web dev server: `pnpm dev:web`. Everything below is explained in [docs/PARITY.md](docs/PARITY.md).

## Where does my change go?

| Change | Goes in | Then |
| --- | --- | --- |
| Rule or mechanic | `packages/engine` | add or update an engine test; if outcomes change intentionally, `pnpm scenarios:record`; `pnpm ios:assets` |
| Colour, font, radius | `packages/design/tokens.json` | `pnpm tokens` |
| Unit art, map, 3D models | the web sources | `pnpm ios:assets` regenerates what iOS bundles |
| Anything a player sees or taps for a new mechanic | web UI **and** iOS UI | same change, or add a line to the parity list |
| Layout, gestures | per platform | native to the device; keep the same names and wording |

Never put rules logic in `apps/web` or `apps/ios`. If a UI needs a rule answer, add a query to the engine.

## Before you push

    pnpm parity          # tokens, typecheck, all tests, iOS bundle fresh, scenarios reproduce on the bundle

On a Mac also run `cd apps/ios && xcodegen` once after pulling (the Xcode project is generated from `project.yml`),
then run `scripts/ci-ios.sh` locally (iPhone and iPad simulator build, tests and screenshots). GitHub CI no longer
builds iOS: this local Mac simulator check is the iOS gate and must pass before merging.

## Which gates a change needs

Some gates only matter for some changes. `node scripts/needs-gates.mjs` diffs your branch against `origin/main` (or a
base you name, or a range like `6e8b806..b693a82`) and prints each gate with the paths behind it. The release-plan
workflow posts the same output on every release PR.

**Balance run** (`node packages/balance/cli.mjs run`, about 1,500 bot games). Needed only when bot games can play out
differently:
- `packages/engine/src/`: rules, combat, movement, economy, research, abilities, the bot (`ai.ts`), and the setup and
  map (`data/ironTide.json`)
- `packages/balance/src/`: the baseline bot and the harness's game loop
- `packages/scenarios/scenarios/`: a re-recorded scenario means replayed bot wars no longer end the same way

Not needed for the server, auth, logging, push, email, hosting, the web, iOS and Android UIs, design tokens, docs, CI,
tests, or engine files that only describe or record (`info.ts`, `diary.ts`, `version.ts`, `community.ts`,
`data/wordfilter.json`). A quick test: if `pnpm test` passes with no `pnpm scenarios:record`, the bot wars are
unchanged and balance can't have moved. When the script says no, the release plan writes "no gameplay change" and the
reason. The path lists live in `scripts/needs-gates.mjs`; when unsure, a path needs the gate.

## Paid art

Licensed models never go into this public repo. They live in the private `johntylernyc/iron-tide-assets` repo, with their licences.

- `pnpm assets:fetch` clones or updates it into `.licensed-assets/` and copies the files to their git-ignored homes (`apps/web/public/models/infantry/`, `apps/ios/IronTide/Resources/Licensed/`). Without access it does nothing and the builds use the free models.
- CI fetches them only if the `ASSETS_TOKEN` secret exists (a fine-grained token with read access to the assets repo's contents). Fork pull requests never get it.
- To add an asset: put the original and its licence under `source/`, the files the builds read under `web-public/` or `ios/`, and keep a free fallback in the code. Soldier: `scripts/infantry-from-fbx.mjs`, then `scripts/soldier-to-usdz.mjs .licensed-assets/ios/soldier.usdz`.

## Release plans

Work ships in batches. Each release has one **plan issue** (label `release-plan`, from the "Release plan" issue
template) and one **milestone** with the same version (`0.3.2 Leave everywhere`). The plan lists the PRs and issues in
the release, the merge order, and the gates. Only John approves a plan, its scope changes, and the merge to `main`.

| Stage | What you do |
| --- | --- |
| Idea or requirement | Open an issue. With no milestone it gets `needs-plan` automatically. |
| Early work | You may open a **draft** PR before a plan exists. Label it `needs-plan` and say which issue it serves. |
| Planned | John (or a maintainer, for John to approve) files the plan issue and milestone, and lists the PR in the plan's Scope. Set the PR's milestone. |
| Ready | Retarget the PR to `release/<version>` and mark it ready. Feature PRs merge into the release branch, never into `main`. |
| Released | One PR from `release/<version>` to `main`, after the plan's gates pass. Then close the scope PRs, the plan issue and the milestone. |

The `release-plan` check (`.github/workflows/release-plan.yml`) enforces this on every PR:
- a non-draft PR needs a milestone, and that milestone needs an issue labelled `release-plan`;
- a PR into `release/X.Y.Z` needs the `X.Y.Z` milestone;
- only `release/*` and `hotfix/*` branches merge into `main`.

Branch rules: `main` takes changes only through a PR approved by a code owner (John), with no force-push or deletion.
`release/*` and `hotfix/*` can't be force-pushed or deleted. GitHub doesn't let John approve PRs opened from his own
account, so he merges those with admin bypass (`gh pr merge --admin`). An agent uses `--admin` only when John has said
so for that PR.

Exceptions: `hotfix/<version>` for an urgent production fix (it still needs a milestone and plan issue, even a short
one), and the `no-release` label for repo maintenance such as CI, docs or this process, which John approves.

Releases go one at a time, in the order the plans say. Don't start work for a release whose plan says it waits for an
earlier one. Other labels: `superseded` (replaced by another PR) and `shipped` (already on main); both are safe to close.

## Release gate

`docs/PARITY.md` must have no open gaps that John has not accepted.

## The rulebook

The in-game rulebook (settings cog, web and iOS) is generated from `packages/rulebook`. Numbers come from the engine; the explanations are in `packages/rulebook/src/chapters.ts`. When you change a rule or a power ability, update the matching chapter, then run `pnpm ios:assets` and commit `Generated/rulebook.json`.
