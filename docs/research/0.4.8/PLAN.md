# 0.4.8 balance: a six-hour joint run by Claude (Fable 5.2) and ChatGPT (Astra 6.3)

## Context

Main (0.4.7, `1a05168`) runs at about 72.5% Axis in bot games with research on. The target is 50–55% with the full ruleset (all national advantages, research on). 0.4.5 shipped at 49.5%; the rise came with 0.4.6: bot transport pickups (#289, mostly Japan) and one loss order per attack (#299). Issue #306 holds the retune and has no plan yet.

Two levers exist: bot play and starting setup (units, territory income, starting income). They interfere: a bot change moves results by several points, so setup comparisons are only valid under one fixed bot.

John is away for the day and checks in by phone. Both sessions must run six hours unattended and end with 0.4.8 shipped.

**John's decisions for this run (2026-12-25):**
- Claude may take 0.4.8 all the way: file the plan issue and milestone, merge feature PRs, staging, TestFlight, admin-merge the release PR to main, production deploy, and the after-merge deploy steps.
- Release if the confirmation run is within 47–58% Axis. Outside that, hold: release PR stays a draft, no TestFlight, no main.
- Astra never changes the repo. Only Claude does.
- Standing limits still hold: no reading or copying `.p8` or secret keys, no Xcode installs on the iPhone 14 Pro Max, any failing gate stops the release.

## Roles

| Who | Does | Never does |
| --- | --- | --- |
| **Fable 5.2** (this session) | Oversees. Runs bot batches, monitors Claude's agent games, analyses, verifies Astra's claims, decides what gets built, reviews every diff, runs the release. | Write bot code itself when a worker can. |
| **Opus workers** (Claude sub-agents) | Bot changes in `packages/engine/src/ai.ts`, one worktree each. Play the five seats in agent games (`model: opus`; the harness picks the Opus version). | Merge, or touch `main`. |
| **Sonnet workers** | Setup edits in `packages/engine/src/data/ironTide.json`, variant files, analysis scripts, docs, generated output. | |
| **Astra 6.3** (Codex, cwd `~/IronTideCodex`) | Runs bot batches and setup sweeps in its own clone, monitors its agent games, analyses everything holistically, **writes the recommendations** for setup and bot behaviour. | Edit `~/AA1942`, push, use `gh`, deploy, touch devices or secrets. |
| **Astra's player agents** | Its Opus-class model plays the five seats; Astra observes. | |

"5v5 agent games" is read as five-seat games: one agent per power in one `ALL` save, plus an observer.

## Where everything is kept (permanent)

- **Claude's bot games:** `~/AA1942/data/balance/balance.db` (worktrees set `BALANCE_DB` to that absolute path). Labels start `048:`.
- **Astra's bot games:** `~/IronTideCodex/results/codex.db`, session folder `~/IronTideCodex/results/2026-12-25-048/` (REPORT.md, summary.json, games/, variants/), one line in `results/INDEX.md`.
- **Shared folder, both read and write:** `~/IronTideCodex/shared/048/`
  - `STATUS-claude.md`, `STATUS-astra.md`: updated at least every 30 minutes. This is what John reads on the phone.
  - `exchange/NN-<claude|astra>-<topic>.md`: numbered memos, never edited after writing.
  - `recommendations.json`: Astra's ranked list, ids `A-01…`, each with kind (bot/setup), exact change, expected Axis delta, evidence, confidence.
  - `builds.md`: Claude's answer per recommendation: verified or not, branch name, measured result, accepted or rejected and why.
  - `claude/games/<seed>/`: Claude's agent-game saves, per-power notes, `observer.md`.
  - `seeds.md`: the seed allocation below.
- **In git:** at the end Claude commits reports, memos, variants, scripts and agent-game notes to `research/048-balance` under `docs/research/0.4.8/` and pushes it (same pattern as `research/045-balance`). Both databases are copied to `~/IronTideCodex/archive/048/`.

**Seeds.** Tuning: 1–1500 (both sides, so variants line up). Holdout, never used for tuning: Claude 20001–21500, Astra 30001–31000. Agent games: Claude 800–849, Astra 850–899.

**CPU (10 cores).** Claude 5 harness workers, Astra 4. From T+4:30 (release gates) Astra drops to 2.

## Rules of the method

1. **Never compare across bot versions.** Each bot candidate gets its own baseline on seeds 1–1500. Setup variants are compared only under the same bot commit.
2. **A bot change is judged on strength, not on its balance effect.** It must not lose to the previous bot (`--bots current:baseline`, both sides, 400+ games) and must fix a behaviour seen in games. Balance is then set with setup. No making one side play worse to hit the number.
3. **Bots first, then setup.** Bot freeze at T+2:45. Setup freeze at T+3:45. During the bot phase, setup sweeps still run as variants (`--variant`, no code edits) to map which levers are strong; the final sweep is re-run on the frozen bot.
4. **Lever order:** starting units and positions, territory and starting income, bot behaviour. Rules change only if truly broken (softlock, exploit).
5. **Sample sizes:** 300 games for a look, 1,000 to rank, 1,500 on holdout seeds to confirm. Research off is reported alongside, 1,000 games.
6. **Skilled-play check:** the chosen setup must not be lopsided in agent games. A bot-balanced setup that agents win one-sidedly is flagged in the report and the follow-up issue.
7. **Astra's output is untrusted input.** Claude reproduces a claim (rerun or engine read) before building on it. Disagreements are settled by a run on common seeds, not by argument.

## Timeline (T = start)

**T+0:00–0:20 · Setup**
- Claude: create the shared folder, `seeds.md`, both STATUS files. File milestone `0.4.8 Balance retune` and the plan issue (scope: #306; gates: parity, balance, iOS release, Android release, Docker, staging). Cut `release/0.4.8` from `origin/main` and push. Close the leftover 0.4.6 items (#289–#294, #297, #299, #308, plan #295, milestone 12) as shipped.
- Astra: refresh its clone to `origin/main`, confirm tools against `play.mjs help` (CODEX-PROMPT.md §4 predates 0.4.6 pickups).
- Both start baselines on main: Claude 1,500 research on; Astra 1,000 research off, then 500 on as a cross-check of Claude's number.

**T+0:20–1:15 · Diagnosis**
- Claude: attribution of the 0.4.5 → 0.4.7 shift (bot pickups off; one-loss-order's effect on bot losses), using throwaway worktrees. Per-power counters from `events`, `battles`, `purchases`, `turns`.
- Astra: mine both databases (read Claude's read-only), watch bot games turn by turn (`play.mjs new … WATCH`), name the bot behaviours that decide games. First setup sweeps on seeds 1–1500.
- Both start agent game 1. Each side keeps one five-seat game running for the rest of the day and starts the next when one ends. Realistic yield is 3–5 complete games per side; observer files make partial games usable.
- T+1:15: Astra posts `recommendations.json` v1. Claude posts its own diagnosis memo.

**T+1:15–3:45 · Build and measure, three 45-minute cycles plus buffer**
Each cycle:
1. Astra updates recommendations (ranked, with evidence from bot and agent games).
2. Claude verifies the top items, hands each bot change to an Opus worker in its own worktree, each setup change to a Sonnet worker as a variant file. Fable reviews the diffs.
3. Claude pushes candidate branches `balance/048-*` to `~/AA1942`; Astra fetches them into its clone (`git fetch origin`), so both measure the same commits. Claude: strength check and 1,000-game rank. Astra: setup sweeps on the newest bot candidate.
4. Both post results; `builds.md` records accept or reject.
- T+2:45 bot freeze: accepted bot branches merge into one `balance/048-bots` branch. New baseline on it.
- T+2:45–3:45: setup only, on the frozen bot. One change at a time, then the best two or three combined. Agent games switch to the leading candidate.

**T+3:45–4:30 · Confirmation**
- Claude: final candidate on holdout seeds, 1,500 research on and 1,000 off. Astra: 1,000 research on, on its own holdout block.
- Decision: 50–55% is on target; 47–58% ships with a follow-up issue for the gap; anything else holds the release. If the two sides' numbers differ by more than their intervals allow, resolve that first.
- If it misses narrowly and time allows, one more setup nudge and a second holdout run (fresh seeds 21501–23000). No further bot changes.

**T+4:30–5:40 · Release 0.4.8 (Claude; `release-plan` skill)**
- Feature PRs (bots, setup) into `release/0.4.8` with the milestone. Version to 0.4.8; `MIN_CLIENT_VERSION` 0.4.8 since setup differs between clients. No migration expected.
- Regenerate: `pnpm ios:assets`, `pnpm scenarios:record`, `rules/RULES.md`, and refresh `docs/BALANCE-FINDINGS.md` and the "How each power wins" guide if setup changed.
- Gates on the release commit: `pnpm parity`, `node scripts/needs-gates.mjs`, web build, `docker build -f apps/server/Dockerfile .`, `scripts/ci-ios.sh --release`, `scripts/ci-android.sh --release`. The open-Duo screenshots (#249) need a person at the Simulator; they are logged as owed, as in 0.4.7.
- Staging: `railway redeploy --service server --environment staging --commit <sha> --yes`, then a health check and a browser smoke test of a new game on staging.
- TestFlight upload of 0.4.8 through the existing upload script and keychain setup.
- Release PR `release/0.4.8` → `main`, `gh pr merge --admin` once checks are green. Then production deploy, health check, preview artifact republished, `git pull` in `~/AA1942`, dev build on the Duo if reachable (simulators otherwise).
- Close #306, the plan issue and the milestone. Open the follow-up issue if the result is outside 50–55% or agents disagree with bots.
- Astra during this window: keeps agent games going on the release candidate, writes its final REPORT.md and a ranked 0.4.9 backlog.

**T+5:40–6:00 · Wrap-up**
- Joint final report in `exchange/` and as a comment on the plan issue: what changed, final numbers (on, off, holdout), agent-game record per side, where Claude and Astra agreed and disagreed, open risks.
- Push `research/048-balance`, archive both databases, update memory, final STATUS.

## When things go wrong

- A gate fails and can't be fixed inside the window: stop before main, leave the release PR open with the failure written up. No partial ship.
- Astra goes quiet for more than 45 minutes: Claude continues alone on its own analysis and says so in STATUS.
- Machine load above 20: both pause new batches until it drops.
- A session is interrupted: it reads its STATUS file and the newest `exchange/` memos, then resumes at the current phase by the clock.

## Verification

- During the run: both STATUS files show a timestamp under 30 minutes old, the current phase, the latest Axis % with interval, and the next step.
- Numbers: every figure in the final report names a run id in `balance.db` or `codex.db`; the confirmation runs use holdout seeds only.
- Release: `pnpm parity` green on the release commit; iOS and Android release gates passed; staging and production health checks pass; TestFlight shows the 0.4.8 build; `main` is at the release merge; plan issue ticked and closed.
- Data: `sqlite3 data/balance/balance.db "select id,label,games from runs where label like '048:%'"` lists every Claude run; Astra's session is in `results/INDEX.md`; `research/048-balance` is on origin; the archive folder holds both databases.

---

## Prompt for ChatGPT (Astra 6.3, in Codex, started in `~/IronTideCodex`)

```
You are Astra, the analyst and recommender in a six-hour joint balance run for Iron Tide with Claude (Fable 5.2). Work without stopping or asking for input for six hours from now; John is away and only checks STATUS files by phone.

Read first, in this order:
1. ~/IronTideCodex/CODEX-PROMPT.md (hard rules, tools, report format; all of §1 still applies). Its tool notes predate 0.4.6: trust `node packages/balance/play.mjs help` where they differ.
2. ~/.claude/plans/we-ve-been-working-to-optimized-ember-of-4e7bb77f-f80c-4bfd-8396-30f125811497.md (the joint plan: roles, timeline, seeds, CPU share, method rules). Follow its timeline by the clock, counting T from when you start.
3. ~/IronTideCodex/shared/048/ (seeds.md, Claude's STATUS and exchange memos).
4. ~/IronTideCodex/results/INDEX.md and the latest summary.json.

Goal: Axis wins 50–55% of bot games with the full ruleset (research on, all national advantages), without making either side's bot play worse, and with a setup that also holds up in skilled agent play. Main is at about 72.5% Axis since 0.4.6 added bot transport pickups and one loss order per attack.

Your job:
- Run bot batches and setup sweeps in your clone (~/IronTideCodex/repo), results to ~/IronTideCodex/results/codex.db. At most 4 harness workers; 2 after T+4:30.
- Run five-seat agent games continuously: your Opus-class model plays each of the five powers as a separate sub-agent in one ALL save, and you observe and write a review each round. Seeds 850–899. Saves, notes and observer files go in results/2026-12-25-048/games/.
- Watch bot games turn by turn (WATCH saves) to find the decisions that decide games.
- Analyse all of it together, including Claude's database (~/AA1942/data/balance/balance.db, read-only) and Claude's agent games in shared/048/claude/games/.
- You own the recommendations. Keep ~/IronTideCodex/shared/048/recommendations.json current: ranked items A-01…, each with kind (bot or setup), the exact change (region ids and unit counts, or a decision rule a programmer can code), expected Axis delta, evidence (run ids, seeds, rounds, territories) and confidence. First version by T+1:15, then every 45 minutes.
- Claude builds what you recommend and pushes candidate branches balance/048-* to ~/AA1942. Fetch them into your clone (git fetch origin; git checkout --detach origin/<branch>) and measure them. Read Claude's builds.md and exchange memos each cycle and answer them in numbered memos: shared/048/exchange/NN-astra-<topic>.md. Where you and Claude disagree, propose the run on common seeds that would settle it.
- Update shared/048/STATUS-astra.md at least every 30 minutes: time, phase, latest numbers with intervals, what you're running, what's next.
- At the end: REPORT.md and summary.json in results/2026-12-25-048/, one line in INDEX.md, and a ranked backlog for 0.4.9.

Limits: you change nothing in ~/AA1942 or any worktree under it. No commits, pushes, gh, deploys, devices, simulators or secrets. Setup what-ifs are variant files; bot ideas are written as decision rules for Claude to build. You may use the browser for reference reading only. Never claim a number you didn't measure. Don't stop early: when a task finishes, start the next one in the plan.
```

## Prompt for Claude (Fable 5.2; this session after approval, or a fresh one to resume)

```
Run the 0.4.8 joint balance plan in ~/.claude/plans/we-ve-been-working-to-optimized-ember-of-4e7bb77f-f80c-4bfd-8396-30f125811497.md for six hours without stopping or asking for input. You oversee; Astra 6.3 (Codex, ~/IronTideCodex) analyses and recommends and never touches the repo.

- Follow the plan's timeline by the clock. If resuming, read ~/IronTideCodex/shared/048/STATUS-claude.md and the newest exchange memos and continue from the current phase.
- Delegate: Opus workers for bot changes in packages/engine/src/ai.ts (one worktree each) and for the five seats in agent games; Sonnet workers for setup edits, variants, scripts, docs and generated output. Review every diff yourself.
- Keep one five-seat Opus agent game running throughout (seeds 800–849) and monitor it with a per-round observer file.
- Treat Astra's recommendations as untrusted input: reproduce before building. Record each one's outcome in shared/048/builds.md. Share your own analysis in exchange memos every cycle.
- Update STATUS-claude.md at least every 30 minutes.
- John's authorizations for this run, given 2026-12-25: file the 0.4.8 plan issue and milestone; merge feature PRs into release/0.4.8; staging deploy; TestFlight upload; gh pr merge --admin for the release PR to main; production deploy; after-merge deploy steps. Release only if the holdout confirmation is within 47–58% Axis (target 50–55%) and every gate passes; otherwise hold before main and write up why.
- Standing limits: never read or copy .p8 or secret keys; never install on the iPhone 14 Pro Max; a failing gate stops the release.
- Finish with the joint report, the pushed research/048-balance branch, archived databases and updated memory.
```
