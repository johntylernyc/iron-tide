# Releasing Iron Tide on iOS (TestFlight first)

Owner: John (Apple ID, agreements, clicks in App Store Connect). Claude does the code, build and docs.
Status key: [x] done, [ ] to do. **Who** is C (Claude), J (John).

Gates: every release runs parity and the web and Docker builds on its release commit. `node scripts/needs-gates.mjs`
says which others it needs (CONTRIBUTING.md, "Which gates a change needs"):
- the full iOS gate, `scripts/ci-ios.sh --release` (iPhone Duo folded and open, Pro, Pro Max, iPad), only when the iOS
  app, what it bundles or the server API it calls changed; otherwise the plan writes "no iOS change", and there is no
  TestFlight build;
- a balance run only after a gameplay change (rules, setup, map or bot); otherwise "no gameplay change" and why.

Plan: **TestFlight external beta first** (lighter Beta App Review, up to 10,000 testers via a public link, builds last 90 days). Unlisted App Store distribution is a later step: it needs full App Review plus a request form that the account owner submits to Apple, and has been slow in 2026.

## 0.4.9: the Atlantic opening, and bots that play for the win

**Release candidate** (2026-12-29), on `release/0.4.9`. What this release is for, in John's words: no lopsided balance (neither side winning more than about 55% of bot games) and no opening that decides the game once it is known. A capital falling some of the time is part of the game and is not counted as a fault. Skilled-play issue: #317.

- **Why.** Openings that decided a bot game in the first three rounds, each a sure thing once known:
  - **The Atlantic strike.** In 0.4.8 Germany could send four submarines at the US Atlantic fleet on its first turn, before the US had moved. The fleet had no destroyer, so the submarines fired first every round and sank everything in 93% of tries, for about one submarine. Forced on every game, that opening moved bot games 31 points toward the Axis.
  - **The tank rush on Moscow.** Four German tanks a turn through Ukraine took Moscow by round 3 in a third of games and moved bot games 27 points toward the Axis, because the Russian bot did not answer it (measured on the 0.4.8 starting position, before the reply below was written).
  - **The British landing on Berlin.** This one was a fault of this release's own Axis bots, found in testing and fixed before release: playing for the points, Germany sent its army east and bought nothing for its capital, so three destroyers, then five transports, then twelve units ashore in round 3 took Berlin in two games in three.
- **Starting position.** Two units start somewhere else; nothing is added or removed:
  - **United States:** the Pacific Coast destroyer starts in the Western Atlantic with the battleship, carrier and transport. The Pacific Coast keeps its cruiser.
  - **Germany:** the Sargasso Sea submarine starts in the Baltic.
  - With a destroyer in the fleet the submarines no longer fire first, and US aircraft can hit them; with three submarines in reach instead of four, the strike sinks the whole fleet in 7% of tries and costs Germany 23 credits of submarines for 20 of ships. Forced on every game it is now worth 4 points to the Axis, give or take 6 (216 wins of 400 against 199 without it), where it was worth 31.
- **Bots that play for the win.** The rules of victory are unchanged; the bots now play to them:
  - they count victory points as they will stand at the round-end check, after the seats still to move, and attack, garrison, buy and stand to win there or to deny the other side;
  - they hold the victory points they capture;
  - the Axis bots play for the points from the first round: they value the ground on the road to a victory territory, mass at the head of that road, and strike an invasion fleet the forecast says they can sink.
- **Bots that answer a threat to the capital.**
  - **Germany and Japan buy for a landing they can see.** When one enemy power's seaborne troops would take the capital, they buy infantry for it, up to what the capital's factory can place, before tanks or a new factory.
  - **They throw a landing back.** When a landing takes a victory city beside the capital, the capital's army retakes it the same turn, as long as the capital still holds afterwards. A power whose own capital has fallen sends everything in reach to retake it.
  - **Russia answers a storm on Moscow.** It keeps the garrison Moscow needs, buys infantry there while besieged, and counterattacks the besieging army only when that should clear it.
  - Forced on every game, the tank rush is now worth nothing to the Axis (200 wins of 400 against 199; Moscow lost by round 3 in 3 games of 400, from 33 of 100). The British landing no longer takes Berlin (0 of 400 by round 6, from 66 of 100 by round 3); Britain lands in France instead and Germany wins the battle to take it back the next turn in 370 games of 386.
- **Stranded transports (#317).**
  - Troops aboard a transport with no landing left may stay aboard.
  - An empty transport no longer blocks the end of attack moves when nothing can board it and land.
- **A bot turn that could not end.** In two recorded positions the bot set a loss order that its own count took straight back, for ever. Fixed, with both positions as tests.
- **Speed.** The new replies cost about 5% a bot turn (measured on 100 games). Bot turns were about 140 ms against 165 in 0.4.8 before them, so they stay faster than 0.4.8.
- **Help.** "How each power wins" is updated for the new data, on web, iOS and Android.
- **Compatibility**
  - No database migration. The next is still 24.
  - `MIN_CLIENT_VERSION` is now 0.4.9, because the starting setup, the bots and the transport fix changed how a game replays: clients below 0.4.9 are refused and get the update message.
  - Online games already running carry on with the units they have.
- **Balance.** Bot games, research on. The target is 50–55% Axis; the measured rate is at its lower edge, close to even.
  - Tuning seeds 1–400: 49.8% Axis (199 of 400).
  - Confirmation on 1,500 new seeds: **48.7% Axis** (731 games; 95% interval 46.2–51.3), no faults. This is 19 games under the 750 that 50% needs. A second, independent block of 1,000 new seeds gave 51.7% (517; 48.6–54.8). Together: **49.9% of 2,500**.
  - Neither side wins more than 52% in either block. John accepted this as balanced on 2026-12-29: the aim is that no side wins more than about 55%.
  - The same bots on the other starting position that was tried (the destroyer moved, the submarine left in the Sargasso Sea): 58.8% of 400, so the submarine stays in the Baltic.
  - Neither side's bots got weaker in this last round of work: against the bots frozen before it, the new Axis bots win 6.5 points more with the same Allies (give or take 6), and the new Allied bots hold the Axis 3.5 points lower (give or take 5).
  - **Research off is still lopsided, and is not fixed here.** With the research option turned off (it is on by default) the Axis wins 62.8% of 400 new seeds, 15.5 points above research on for the same seeds (give or take 6). It was 66.4% in 0.4.8. Tracked in #317.
  - Roles in bot games: no capital is lost by round 6 in more than 1.3% of games (Moscow 1.3%, from 7.8% in 0.4.8), and no power is under half its starting income at round 8 in more than 8%.
  - Five-seat agent games (strong play, rounds 1–5, twelve games): Germany held Berlin in all twelve and Russia lost Moscow in one. On the 0.4.8 start the same day, Germany lost Berlin in two games of six. No seat reported more than 4 of its 58 turns as minor or empty.
- **Still open: strong openings against the bots.** None of these ends a game in the first rounds any more, but each still moves bot games when forced on every game, and strong players lean Axis overall (the Axis won or led in eight of the twelve agent games; both Axis wins came through India and Egypt with no capital taken). They go to the next plan (#317):
  - **The British landing** still costs the Axis 19 points (124 wins of 400 against 199; give or take 6), now through France instead of Berlin.
  - **Egypt on Germany's third turn**, through neutral Turkey and the Levant: 10 points to the Axis (give or take 7).
  - **Japan's first-turn attack on Siberia**: 3.5 points (give or take 7), with Moscow lost by round 6 in 7.5% of games.
  - **Scripted strong-Axis openings** (skilled-v2): 62% Axis of 400.
- **Tried and not taken**
  - The destroyer alone: 55.07% and 54.8% with the previous bots, 58.8% with these. The Sargasso submarine to the Central Atlantic instead of the Baltic: no better.
  - A destroyer for both Atlantic fleets; US ships starting in the Caribbean; fewer submarines with no destroyer.
  - More infantry in Moscow or Egypt, a UK fighter in Egypt, stronger neutral Turkey and Levant, fewer German tanks, Siberia's infantry moved west: none stops the plan it was aimed at.
  - Bots: counting units on order as the capital's guard in every decision (14 points too strong for the Axis); keeping reinforcements out of a France that a landing would take anyway (the US walks in a turn early, and no gain over 400 games).

- [ ] Gates on the release commit: parity, web build, Docker build, `ci-ios.sh --release`, `ci-android.sh --release`, balance run
- [ ] Internal TestFlight 0.4.9, uploaded before the production deploy
- [ ] PR `release/0.4.9` to `main`; production health
- [ ] Post-merge deploy steps from CLAUDE.md


## 0.4.8: balance retune

Branch `release/0.4.8` (main `1a05168`, plus `feat/048-bots`). Plan: #314. Retune issue: #306.

- **Why.** 0.4.7 ran 73.5% Axis in bot games (run 189, 1,050 games, research on), against the 50–55% target.
- **Stronger bots.** Judged on strength against the 0.4.7 bot, 400 games each way: −6.75 points of Axis wins with the new bot as the Allies, +6.0 with it as the Axis. The bots now:
  - send only the boats a landing needs, and keep to their planned shore;
  - count a landing as a win only when a ground unit survives;
  - plan landings on neutral territories on purpose;
  - let an undamaged battleship take its free hit first at sea when that loses less, without costing a fighter its last deck.
- **Transport pickups (R046-01).** Troops can't board a transport in attack moves if it could then no longer reach a landing. An agent play test found the bug: a turn could not be ended.
- **Starting position.** These are changes to the starting units only:
  - **Moscow:** 11 to 12 infantry.
  - **Urals:** 4 to 6 infantry.
  - **Siberia:** 2 to 5 infantry.
  - **Egypt:** 2 to 3 infantry.
- **Help.** "How each power wins" is updated for the new setup, on web, iOS and Android.
- **Compatibility**
  - No database migration. The next is still 24.
  - `MIN_CLIENT_VERSION` is now 0.4.8, because the starting setup changed: older apps get the update message.
  - Online games already running carry on with the units they have.
- **Balance.** Bot games, research on, tuning seeds 1–1500: **53.3% Axis** (799 of 1,500; target 50–55%).
  - Confirmation on new seeds, research on: **54.1% Axis** (812 of 1,500, 95% interval 51.6 to 56.6; run 219). A second, independent run on other new seeds gave 54.6% (546 of 1,000).
  - Research off is not balanced: 66.4% Axis (664 of 1,000; run 220), down from 79.3% on 0.4.7. On the same seeds research is worth about 13 points to the Allies.
  - Agent games (five-seat, skilled play): the Axis won 7 and the Allies 5 on this kind of setup, against 5 of 6 for the Axis on 0.4.7. Strong players still find the Axis easier; a follow-up issue carries that into 0.4.9.
- **Tried and not taken** (backlog for 0.4.9)
  - UK fleet fixes: the Allies did worse, because Germany went east instead.
  - US transport cap: no gain.
  - Capital reserve: neutral.
  - Land loss order: it helped the Axis.

- [ ] Gates on the release commit: parity, web build, Docker build, `ci-ios.sh --release`, `ci-android.sh --release`, balance run
- [ ] Internal TestFlight 0.4.8, uploaded before the production deploy
- [ ] PR `release/0.4.8` to `main`; production health
- [ ] Post-merge deploy steps from CLAUDE.md

## 0.4.7: the Deco Streamline UI overhaul on iOS

Branch `release/0.4.7` (main `a445c94` plus the overhaul branch). Plan: #311. John pre-authorized the whole run on
2026-12-25: merge, staging and production deploys, and the TestFlight / App Store Connect upload.

- **The Deco Inlay Streamline design system** from December's Compass Rose design exploration, on iOS:
  - Light paper chrome with brass hairlines (the `deco` block in `packages/design/tokens.json`, generated for all
    four platforms; web and Android adopt it in a later release — logged in `docs/PARITY.md`).
  - Four bundled OFL type families as roles: Cinzel (display, letterspaced caps), Cormorant Garamond italic
    (hints and annotations), Barlow Condensed (body, rows, data), Jost (every control, 500 caps).
  - Pill controls; the primary action takes the active power's **muted** tint with a double-outline ring — full
    power colour appears only on dots. Hairline cards with inner brass frames; diamond badges and phase marks;
    segmented odds bars with the stand-off colour.
  - The in-game top bar dissolves into floating chips (power · diamond phase track · treasury). **No bottom
    drawer on phones**: the command panel is a floating card column down the right edge, near the thumb, on every
    width; iPad panel cards float over the map; the table-posture Duo keeps its lower-half panel; the folded
    Duo keeps its CoverStrip. The 0.4.6 inspect card and CPU turn summary float over the map on all widths.
  - The battle cinematic intentionally stays a dark scene.
- **Compatibility**
  - UI only: no rule change, no database migration (next is still 24), and `MIN_CLIENT_VERSION` stays 0.4.6.
  - Recorded scenarios and the engine bundle are unchanged by the UI work.

- [ ] Gates on the release commit: parity, web build, Docker build, `ci-ios.sh --release`, `ci-android.sh` if flagged; balance not needed (no gameplay change: no rules, setup, map or bot edits)
- [ ] Internal TestFlight 0.4.7 (App Store Connect)
- [ ] PR `release/0.4.7` to `main` (pre-approved by @johntylernyc 2026-12-25); production health
- [ ] Post-merge deploy steps from CLAUDE.md

## 0.4.6: play-test fixes

Branch `release/0.4.6` (main `5d54899`, plus the eight `feat/046-*` branches). Plan: #295. All from @johntylernyc's play test on 2026-12-23.

- **Transport pickups in attack moves (R046-01, #289).** An empty transport may sail in attack moves to pick up your troops, as long as it ends the phase with an amphibious landing. Attack moves can't end while a transport that sailed empty, or took troops on this phase, hasn't landed them. Loaded transports work as before. The bots use it, mostly Japan.
- **One loss order per attack (#299).** The attacker sets one loss order for each attack, and every loss in that battle follows it, wherever the units came from. Before, each source zone was its own army, and ties between one-unit armies went by zone id, so a cruiser could die before a destroyer. Turns in progress with the old per-army orders are converted on load.
- **Battle summary (#297).** Land units lost aboard a sunk transport now count in the losses, profit and war ledgers. A finished battle lists every unit from every round, and units lost earlier are struck through with their round. Each round still shows on its own during the battle.
- **Research results online (#290).** iOS and Android show the research dice again in online games. The bridge read the result before the server had rolled it.
- **CPU turn summary (#294).** When your turn starts after CPU turns, a card lists what each CPU power bought, attacked, captured and deployed, and the map draws those attacks and deploys until you close it. It works in local and online games, and can be turned off in Settings.
- **Attack confirmation in a modal (#291).** Confirm or cancel an attack move in a dialog, with the panel open or closed.
- **Inspect with the panel closed (#292).** Tapping a place with the panel closed shows its units and their total attack, defense and cost. The move tray shows the same totals for the units you picked.
- **Panel polish (#293).** iOS purchase rows stay on one line, the iOS place card no longer draws doubled text, and Undo is full width under the planned orders on every platform. The web top bar's Undo is gone, to match mobile.
- **Compatibility**
  - No database migration. The next is still 24.
  - `MIN_CLIENT_VERSION` is now 0.4.6, because the rules changed: older apps get the update message.
  - Online games already running carry on. A turn with old per-army loss orders converts on load.
  - From this version, profit and war-line figures include cargo lost with sunk transports. Old battles keep what they recorded.
- **Support moves softlock (#308).** A carrier that the rules required to catch a fighter could be refused that same move, so support moves could never end. Fighters with no other landing now board first, the map offers only fighter moves the engine accepts, and a catch the move check refuses no longer blocks the end of the phase. CPU seats also fall back on the catch moves.
- **Balance.** Bot games, research on, 1,500 games at 8de636a: **72.5% Axis** [70.2, 74.7] (target 50–55%; #289 alone was 59.5%). @johntylernyc chose on 2026-12-23 to ship these mechanics and rebalance in a later session (#306). That run had 3 games stuck on the #308 softlock; with the fix, 300 games had 0 errors and the same rate on the same seeds.

## 0.4.5: balance tuning, stronger bots and attacks in shared sea zones

Branch `release/0.4.5` (main `7721af3`, which includes 0.4.4, plus `feat/045-bots`, `feat/045-standoff` and `feat/045-setup`). Plan: #278. Research: `docs/research/0.4.5/` (branch `research/045-balance`).
@johntylernyc approved the whole run on 2026-12-23: merge, Railway deploy, release build and TestFlight. 0.4.4 (#287) landed first, the same session, as John asked.

- **Starting position C5a** (#278). These are changes to the starting units only; no rule changes.
  - **Italy:** +2 infantry, +1 tank. There is now a German transport and destroyer in the central Mediterranean.
  - **Neutral garrisons:** Iran goes from 2 to 4 infantry, and Kazakhstan from 1 to 3.
  - **Egypt and Burma:** +1 infantry each.
  - **Germany:** +2 infantry, +1 tank.
  - **US:** −4 infantry, −1 artillery, −1 destroyer.
  - **UK:** −1 tank, −1 destroyer.
- **Stronger bots (#267).** The bots now:
  - target victory points and play for the turn limit;
  - keep credits back for the neutral penalty;
  - counter enemy landings, and stop attacking Moscow at long odds;
  - buy enough transports for their troops;
  - deploy new US transports to the Atlantic, not the Pacific (bug fix);
  - play the Allies more actively: the UK holds Egypt and India, Russia attacks thin neighbours, and the US and UK land together.

  Bot games take about 1.7 times as long. Japan builds a mainland factory again.
- **Attacking in a shared sea zone (R045-01).** In attack moves, you can now attack enemy ships that share a sea zone with yours. Select your ships and choose the zone they're already in, like any attack. Before this, a single enemy submarine could block your transports there.
- **Help (#260).** The rulebook has a new chapter, "How each power wins", on web, iOS and Android.
- **Compatibility**
  - No database migration. 0.4.4 took 22 and 23; the next is 24.
  - `MIN_CLIENT_VERSION` is now 0.4.5: older apps get the update message.
  - Online games already running keep their own state and carry on.
- **Balance.** Bot games, research on: BAL_ON. Research off: BAL_OFF.
  - Agent games (one Claude agent per power) on the setups this one was built from: C4 went 1–3 against the Axis, and C1 went 4–0 for the Axis.

- [ ] Gates on the release commit: parity, web build, Docker build, `ci-ios.sh --release`, `ci-android.sh --release`, balance run
- [ ] Internal TestFlight 0.4.5, uploaded before the production deploy
- [ ] PR `release/0.4.5` to `main` (approved by @johntylernyc on 2026-12-23); production health
- [ ] Post-merge deploy steps from CLAUDE.md
## 0.4.4: player profiles that tell a story

Branch `release/0.4.4` (main `e9393e7` plus #280 → #285, in that order). Plan: #261. Go-ahead for the release from
@johntylernyc on 2026-12-23, after 0.4.3 landed.

- **Forfeit and the reliability rates (#280):** Leave from a running online game is a Forfeit on web, iOS and Android,
  recorded and never a loss. The profile shows the forfeit, timeout and grace-period rates (each out of the online games
  started) and the median turn time.
- **War lines (#281):** one compact line per war and power (packages/warbook statline.ts), written when an online war
  finishes, backfilled once per boot for finished wars already on profiles, and carried by device wars, which every app
  now sends to the account as they finish (Android uploaded none before).
- **Play-style analytics (#282):** `GET /me/profile` returns the analytics for every scope (overall, Axis, Allies, each
  power) and source (online, all), with percentiles against every player with 5+ online wars in a scope and a scouting
  report. `GET /players/:id/profile` shows another player's online profile to players who share a game or a friendship
  with them, never across a block. PRIVACY.md updated (2026-12-22).
- **The profile on every platform (#283 web, #284 iOS, #285 Android):** scope switch, Online / All, the scouting report,
  percentile bars, income by round against the average player, spend mix, the power wheel, the battle map, and a player
  sheet from names in lobbies and games. #285 also ports the grace-period banner and strikes wording to Android.
- **Compatibility:**
  - **Migrations 22** (`online_plays.forfeited_at`, `graced`; `turn_log`) **and 23** (`war_lines`). Both are additive.
  - `MIN_CLIENT_VERSION` stays 0.4.2. Older apps keep playing and still get `autoLeave` on the profile; they call a
    running game's Leave "Leave", and it counts as a forfeit.
  - The war-line backfill runs on the first timer tick after the deploy (log line `war lines: added N for M war(s)`);
    `node dist/index.js backfill-lines --dry-run` counts it by hand.
  - Leaves before 0.4.4 left no trace, so forfeits count from this release. Device wars before 0.4.4 have no line.
- **Balance:** no gameplay change (profiles, server bookkeeping and UI; no rules, setup, map or bot change), so no
  balance run.

- [x] Gates on the release commit `327e1b4` (C):
  - `needs-gates`: ios and android yes, balance no;
  - `pnpm parity`: engine 406, warbook 16, web 253, server 374, rulebook 15, scenarios 8, balance 3; iOS assets current,
    bundle reproduces 6 scenarios;
  - web build and Docker build;
  - `scripts/ci-ios.sh --release`: Duo folded, Pro, Pro Max and iPad, `** TEST SUCCEEDED **`. `--duo-open` needs the
    simulator unfolded by hand (not run);
  - `scripts/ci-android.sh --release`: phone, tablet, and foldable folded and open.
- [x] Staging (C, 2026-12-23): deployed `327e1b4` from GitHub with `railway redeploy --commit` (deployment `e72ab628`;
  `railway up` from home timed out four times). Migrations 22 and 23 applied; the backfill logged `war lines: added 5 for
  2 war(s)`. With three Resend test accounts (deleted after): a shared game gives a `p_` reference and opens the other
  player's online-only profile; a stranger gets a 404; Forfeit from a running game counts in the forfeit rate, not as a
  loss or a timeout; after a block the profile is a 404; a 0.4.2 app still gets in. Grace periods and timeouts need the
  turn timer, so they rest on `autoleave.test.ts`; the Online / All and scope switches were checked on the web build and
  in the iOS and Android renders, not on staging.
- [ ] PR `release/0.4.4` to `main`; production health; the backfill's log line
- [ ] Internal TestFlight 0.4.4

## 0.4.3: Android tester builds through Firebase App Distribution

Branch `release/0.4.3` (main `d70dfee` plus #274, by @amlw-agent). Plan: #277. @johntylernyc renumbered on 2026-12-22:
#274 became 0.4.3, and the profiles release planned as 0.4.3 moved to 0.4.4 (#261) with the same scope.

- **Android tester builds (#274):** `Actions → Android Release Build` can upload the signed APK to Firebase App
  Distribution tester groups (`distribute: true`, `tester_groups`, `release_notes`). It signs in to Google Cloud with
  Workload Identity Federation: a 300 s token, no key in GitHub, only from `main` in the `release` environment. The setup
  is under "Android signing" below. This is for internal testers, not a store release.
- **Versions:** the workflow's `versionName` now defaults to `APP_VERSION` and must be `X.Y.Z`, the form
  `versionAtLeast` reads.
- **Compatibility:**
  - No migration; the next is 22.
  - `MIN_CLIENT_VERSION` stays 0.4.2, so 0.4.2 apps keep playing online.
  - Web, iOS and Android report 0.4.3. iOS has no change beyond the version number.
- **Balance:** no gameplay change (CI, docs and version only), so no balance run.

- [x] Gates on the release commit:
  - `needs-gates`: ios and android yes (the version number), balance no;
  - `pnpm parity`: engine 406, server 37 files, web 243, scripts 13 (including the 6 new upload tests);
  - web build and Docker build;
  - `scripts/ci-ios.sh --release`: Duo folded, Pro, Pro Max and iPad. `--duo-open` needs the simulator unfolded by hand;
  - `scripts/ci-android.sh --release`: phone, tablet, and foldable folded and open.
- [ ] PR `release/0.4.3` to `main` (@johntylernyc approves); production health checked
- [ ] First tester build: `Android Release Build` on `main` with `distribute: true`, then install and play online
- [ ] Internal TestFlight 0.4.3

## 0.4.2: one rule set, sea passage, the map split, and battle odds that match the dice

Branch `release/0.4.2` (main `404361f` plus #275). Plan: #262. Rules and rulings: #270 (`docs/research/0.4.2/rules-spec.md`).
John set the bar for this release on 2026-12-22: **the engine enforces every agreed rule, and the rulebook states it
clearly**. The bot win rate is reported, not a gate (the bots don't yet play well enough to tune against).

- **One rule set (#270).** `rules/RULES.md` is generated from `rules/RULES.template.md` and the engine's
  `ruleConstants.ts`. The in-game rulebook and hints carry the same rule IDs, and every ID needs a test named after it.
  `pnpm rules:md:check` and the drift test in `packages/rulebook` run in `pnpm parity`.
- **Rule changes (R042-01 to R042-20, then rulings 1–16 on #270):**
  - **Sea passage (#263):** fleets sail past enemy transports and past fewer than 3 submarines.
  - **Victory:** 14 VP, with Italy now one of them. 10 VP wins, checked from round 1. After round 16 the most VP wins,
    then territory income (with scorched earth applied), then a draw.
  - **Scorched earth:** half income, rounded up, on Russia's original land, for any power other than Russia.
  - **Neutrals:** 3 credits on entry, or the move is refused.
  - **Bombardment:** hits are capped at the number of units landing, and a battleship fires 1 shot.
  - **Deploy block:** deploy can't end while a bought unit can still be placed.
  - **Facilities:** they go on any land with income.
  - **Aircraft and carriers:** fighters and carriers move separately. An aircraft must keep a safe landing in range, and
    a carrier must keep its promise to a fighter. One carrier can't be promised to two fighters at different zones.
  - **Support moves:**
    - No support moves after an attack move or a battle. Aircraft only fly to land.
    - Troops aboard a transport that fought may still unload.
  - **Transports:** in attack moves they sail only to make a landing.
  - **Combat:**
    - Only the active power's units attack; an ally's units in the zone sit out.
    - The defender's losses are always automatic, cheapest first.
    - Raids are declared in attack moves only.
  - **Retreats:** aircraft fly to any safe landing, and land units go to one shared territory. No retreating onto land
    captured this turn.
  - **Ice:** a ship left in the ice is crushed at the end of its owner's support moves unless it is trapped. Fighters on
    a crushed carrier get the rescue move.
  - **Other:** liberation, mass levy (with the Logistics move), Lend-Lease closers, Japan's fighters +1 on attack only,
    sonar, bomber 7 and fighter 6.
  - **Exploits closed:** setting the defender's loss order, switching to a raid mid-battle, shipping the fixed AA gun,
    and the battle forecast revealing secret research.
- **Map (#264, #265):** 14 coastlines and 3 land borders added. Finland, Iceland and Denmark become their own
  territories, drawn on web, iOS and Android (64 regions). A guard test fails if a region has no geometry.
- **Battle odds (#269):** the forecast replays the real resolution. It covers battles already under way, bombardment
  that already fired, fall-backs and stalemates, and it notes when a neighbouring neutral could still be reinforced.
  Checked against the real fight in 23 scenarios.
- **Apps:** web, iOS and Android show the deploy block, units held in support moves, the neutral cost, scorched-earth
  income, "ice soon", and which aircraft must be caught and which would be lost. The combat-phase raid buttons are gone.
- **Bots:** they play legally under the new rules, with 0 refused actions. Deeper strategy waits (#267).
- **Compatibility:**
  - **Migration 21** (`games.ended_reason`, `ended_notice_due`) ends every online game still running at the deploy,
    because those games are on the old map.
    - They become finished with no winner, a diary note and one push per seated player (no email). They count for
      nobody, on profiles or in analytics results.
    - Apps show "Ended for the 0.4.2 update: this game doesn't count". The server sends no state for these games.
    - The server repeats the check at startup, so a game started on an old server during the deploy is caught.
    - Lobbies and finished games are untouched. An older server reads these rows as games whose last player left.
    - The next migration is 22.
  - **Versions:** `MIN_CLIENT_VERSION` is 0.4.2, so older apps get the update message (426). Ship TestFlight before the
    production deploy, as 0.3.3 did.
  - **Saves:** local saves are rev 4, and older saves aren't loaded.
- **Balance (reported, not a gate):** on the RC (`de78d21`), 1,500 bot games each, 0 errors:
  - research on: Axis 35.6%, Moscow falls in 44.5% of games, Berlin in 6.9%;
  - research off: Axis 56.7%, Moscow 63.9%, Berlin 2.7%.

  The bots aren't yet strong enough to tune against, and the tuning waits for better bots (#262).

- [x] Gates on the RC commit `de78d21` (on the feature branch; to repeat on the `release/0.4.2` merge commit):
  - `needs-gates`: ios, android and balance yes;
  - `pnpm parity`: engine 406, server 362, web 243;
  - web build and Docker build;
  - `scripts/ci-ios.sh --release`: Duo folded, Pro, Pro Max and iPad. `--duo-open` needs the simulator unfolded by hand;
  - `scripts/ci-android.sh --release`: phone, tablet, and foldable folded and open;
  - balance run, reported above.
- [ ] Staging:
  - sea passage past transports and submarines, and blocked by 3 submarines;
  - landings on Iceland and Denmark;
  - a landing at Moscow from the Barents Sea;
  - an old-map game ends with the notice;
  - a 0.4.1 client gets 426
- [ ] PR `release/0.4.2` to `main` (@johntylernyc approves); production health checked
- [ ] Internal TestFlight 0.4.2, before the production deploy
- [ ] Android: code on main only (no store build)

## 0.4.1: pick the bombard sea zone, faster online play, and no false support-moves warning

Branch `release/0.4.1` (main `101cdae` plus #254, #255 and #256). Plan: #242. Started early with `@johntylernyc`'s OK;
he pre-authorized the run to TestFlight, web and Android code once 0.4.0 landed.

- **Support moves (#245, PR #254):** "Finish without any support moves?" no longer shows after support moves in an online
  game (iOS and Android); the web, which never asked online, asks when nothing moved. The shared `idleAdvance(game)` reads
  this turn's diary, not the client's undo log.
- **Faster online play (#244, PR #255):**
  - The move search no longer repeats itself per target. "Select all" takes about 2.6 ms instead of 203 ms (1.1 s worst)
    in JavaScriptCore without a JIT.
  - Battle odds for spoken destination labels are worked out only while VoiceOver or TalkBack runs.
  - The web no longer reruns the search on every render, or resets the board while moves are on their way.
  - Queued moves with no dice go in one request (`POST /games/:id/actions`) on web, iOS and Android, with one undo step
    and request id each. Dice (fight, retreat, raid, research) still go one at a time and are rolled and saved on the
    server first.
- **Bombardment (#241, PR #256):** a cruiser or battleship can sail to a quiet sea zone first, then pick the coast it
  shells. One coast is ordered at once; several are offered. Tapping the coast works as before. Rulebook updated.
- **Compatibility:**
  - No migration; the next is 21.
  - `MIN_CLIENT_VERSION` stays 0.3.3, and older clients keep sending one move at a time.
  - New clients fall back to one at a time on a server without `/actions`.
- **Balance:** no gameplay change, game for game: 1,500 bot games each, research on and off, identical to main. The bots
  run about 2.3× faster.

- [ ] Gates on the release commit: `node scripts/needs-gates.mjs`, `pnpm parity`, web build, Docker build,
  `scripts/ci-ios.sh --release` (`--duo-open` needs Simulator.app, which this Mac lacks), `scripts/ci-android.sh --release`, balance run
- [ ] Staging: `/actions` takes a batch and refuses dice; version gate unchanged; health
- [ ] PR `release/0.4.1` to `main`; production health checked
- [ ] Internal TestFlight 0.4.1
- [ ] Android: code on main only (no store build, as 0.4.0)

## 0.4.0: land the Android app on main (no store build)

Branch `release/0.4.0` (main `3f72420` plus #208, #209, #210 and #211). Plan: #217. Owner: `@amlw-agent`; approvals and
accounts: `@johntylernyc`. **Android Play Store release checklist: not this release.**

- **Shared native bridge (#208):** moves `apps/ios/bridge/bridge.ts` to `packages/bridge/src/bridge.ts` (iOS bundle
  unchanged) and adds `packages/bridge/` to `scripts/needs-gates.mjs`.
- **Kotlin design tokens (#209):** adds `--android-out` to `packages/design/build.mjs`.
- **FCM HTTP v1 push in `apps/server` (#210):** migration 20 (`devices.platform`), counts FCM 200 in `pushUser`'s
  delivered count for push-first turn emails, maps all 11 push kinds to Android channels; stays off until
  `FCM_SERVICE_ACCOUNT_JSON` is configured.
- **Native Android app (#211):** `apps/android` (Kotlin, Compose, OpenGL ES 3.0, V8 JavaScriptEngine), sending
  `X-Iron-Tide-Version` (0.4.0) with 0.3.1–0.3.3 client features, encrypted token storage, folded cover layout,
  `scripts/ci-android.sh`, and `android:` gate in `scripts/needs-gates.mjs`.
- **Compatibility:** migration 20 only adds (`devices.platform` defaults to `'ios'`); older servers and 0.3.3+ clients
  continue working unchanged.
- **Balance:** no gameplay change (`needs-gates`: `balance: no`), so no balance run (#237).

- [ ] Gates on the release commit: `node scripts/needs-gates.mjs` (`balance: no`, `ios: yes`, `android: yes`), `pnpm parity`,
  web build, Docker build, `scripts/ci-ios.sh --release` + `--duo-open`, `scripts/ci-android.sh --release`
- [ ] Staging: migration 20 applies; iOS 0.3.4 and Android finish a two-player game; Android sends `X-Iron-Tide-Version`
  with no 426; leaving on Android as the last player ends the game (`finished`, no deadline); push-first emails work; FCM stays off
- [ ] PR `release/0.4.0` to `main` (`@johntylernyc` approves); production health checked
- [ ] Internal TestFlight 0.4.0 (iOS bundle unchanged, bridge path moved)
- [ ] Android Play Store release (Play App Signing, GCP OAuth SHA-1, Firebase `google-services.json`, Railway `FCM_SERVICE_ACCOUNT_JSON`, remaining `PARITY.md` Android gaps): **not this release**

## 0.3.4: Sign in with Google on iOS, and gates by what a change touches

Branch `release/0.3.4` (main b693a82 plus #243, #247 and #248). Plan: #235. Same flow as 0.3.3.

- **Sign in with Google on iOS** (#234, PR #248): Google's own sign-in (GoogleSignIn-iOS 10) under Sign in with Apple,
  into the same account as Google on the web. A suspended Google account confirms deletion with Google. The button shows
  when the server has `GOOGLE_IOS_CLIENT_ID` (`/auth/config` `google.ios`); staging and production already do. The app's
  first third-party SDK: PRIVACY.md updated, and the archive's privacy report is checked before upload.
- **Balance runs only after gameplay changes** (#237, PR #243): `scripts/needs-gates.mjs` says which gates a change
  needs by path; the release-plan workflow posts it on release PRs.
- **The iOS gate on four device classes** (#239, PR #247): `scripts/ci-ios.sh --quick` (iPhone Pro, iPad) for feature
  PRs, also from the Actions tab; `--release` (iPhone Duo folded, then `--duo-open`; iPhone Pro; Pro Max; iPad) on
  release commits; only when a change reaches the iOS app. The Duo skips the UI tests until #246.
- **Compatibility:** no migration, no rule change. `MIN_CLIENT_VERSION` stays 0.3.3, so 0.3.3 apps keep playing; they
  ignore `google.ios` and show no Google button. `APP_VERSION` and `MARKETING_VERSION` are 0.3.4.
- **Balance:** no gameplay change (`needs-gates`: `balance: no`), so no run (#237).

- [ ] Gates on the release commit: `needs-gates` (balance: no, ios: yes), parity, web build, Docker build,
  `scripts/ci-ios.sh --release` and `--duo-open` (C)
- [ ] Staging: a Google account used on staging web signs in on iOS to the same account; sign out and in; closing
  Google's sheet; a new Google account; a suspended test account deletes with Google (C deploys, J signs in on the phone)
- [ ] App Store Connect privacy labels: add the four **SDK** rows in "App Privacy label" below (reviewed 2026-12-20 against the bundled manifests)
- [ ] PR `release/0.3.4` to `main` (@johntylernyc approves); production health (C)
- [ ] Internal TestFlight 0.3.4 (C)

## 0.3.3: turn polish

Branch `release/0.3.3` (main 6e8b806 plus #232, #238, #233 and #236). Plan: #229. Same flow as 0.3.2, except that
**internal TestFlight 0.3.3 goes out before the production deploy**: from 0.3.3 the server refuses older apps.

- **Cancel any one order online** (#225, PR #232): online games list this phase's planned orders and cancel any one of
  them (orders that relied on it go too), as local games already did. `POST /games/:id/cancel`, web and iOS.
- **Facilities bought in purchase, placed in deploy** (#226, PR #238): a facility is bought in the shop and placed in
  the deploy phase on a territory held since the turn began; one not placed is refunded at the end of the turn; it
  produces from next turn. Rulebook updated. The CPU buys, then places on its richest site.
- **Loss order locked once combat begins** (#227, PR #233): casualty orders and "keep 1 land unit alive" are set during
  attack moves; the web battle window shows them read-only.
- **The orders panel doesn't jump** (#228, PR #236): whatever a click brings up comes in below it (web and iOS).
- **Compatibility:** migration 19 only adds (`game_undo.act`, `ord`); turns begun before it fall back to Undo. **No
  backward compatibility for clients** (@johntylernyc, 2026-12-20): the server answers 426 "Update Iron Tide to keep
  playing online games." on game and lobby routes to apps older than 0.3.3 (`X-Iron-Tide-Version`,
  packages/engine/src/version.ts). Sign-in and the account stay open. An open web tab reloads itself.
- **Balance:** run 188, 1,500 games with research on: Axis 48.2% (0.3.1: 48.3%). Unchanged, still under the 50-55%
  target as before.

- [ ] Gates on the release commit: parity, web build, Docker build, `scripts/ci-ios.sh` (C)
- [ ] Staging: online cancel of one attack order and one transport trip (web and iOS); Japan round 1 buys a facility and
  places it on Manchuria; another skips placing and gets 15 back; loss order read-only in a battle; the panel keeps the
  territory card still while picking units; a 0.3.2 iOS build gets "Update Iron Tide" (C, J for the phones)
- [ ] Internal TestFlight 0.3.3, before production (C)
- [ ] PR `release/0.3.3` to `main` (@johntylernyc approves); production health (C)

## 0.3.2: leave any game, and auto-leave for idle seats

Branch `release/0.3.2` (main def7b17 plus #213 and #222). Plan: #218. Same flow as 0.3.1: one release branch, staging
first, one PR to main, then internal TestFlight.

- **Leave everywhere** (#213): Leave on every row of Your games on the web, and Leave game inside an online game (web
  settings drawer, iOS settings beside Close game). iOS also shows Leave on Waiting for others rows, and the swipe works
  on finished games. One confirmation text on both. When the last player leaves a running game it ends (`finished`, no
  deadline), so the CPU stops playing it and the pushes stop.
- **Auto-leave, the three strike rule** (#222, #219): a timed-out turn gets a grace period of min(8 hours, the turn
  time) with a push, and a last push with 15 minutes left. If it runs out, the CPU takes the seat and one "Removed from
  the game" push goes out (email if no push arrives). A removal is not a loss: it counts only toward the profile's
  auto-leave rate, out of every online game the player started. Two grace periods per game; the third timeout removes the player at
  once. Details: docs/SERVER.md.
- **Compatibility:** migrations 17 and 18 only add (`games.grace_user`, `grace_final`, `seat_timeouts`,
  `profile_wars.auto_left` (unused since 18), `online_plays`, backfilled from running and finished games); an older server still runs on the new schema and passes turns at the deadline as before.
  Older apps keep their current Leave buttons and show a grace period as a later deadline. The engine is unchanged, so
  no balance run (@johntylernyc, 2026-12-20).

- [x] Gates on the release tree: parity, web build, Docker build, `scripts/ci-ios.sh` (iPhone 16 Pro, iPad Pro 13") (C)
- [ ] Staging: Leave from the web row, web drawer, iOS card, iOS row and iOS settings; the last player out ends the game;
  auto-leave in a short-turn game (grace push, "15 minutes left", "Removed from the game", no loss, and the rate on the
  profile); a 0.3.1 iOS build against staging (C, J for the phones)
- [ ] One PR to main with the tested tree; production health (C, John approves)
- [ ] Internal TestFlight 0.3.2 (C)

## 0.3.1: hosting cost and a loss-order fix

Branch `release/0.3.1` (main dd05e21 plus #207, #214, #215, #212 and the #216 fix). John chose (20 Dec 2026) one release
branch, staging first, one PR to main, then internal TestFlight; the external beta stays held.

- **Server** (#207): undo steps in `game_undo` (migration 14), brotli/gzip replies, precompressed web build, immutable
  hashed assets, notifications after commit, `last_used_at` at most every 5 minutes, `action_requests` pruned after two
  days, `game_events` no longer written.
- **Turn emails** (#214): push first; an email only when no push reached a device, unless the player picks "Always"
  (migration 15, `users.email_when_push`, default off). Existing players get the new default; `notify` still turns
  turn emails off. Web and iOS settings are a three-way choice.
- **Diary** (#215): clients that say what they hold get only new entries (migration 16, `games.diary_undos`); another
  power's private notes no longer leave the server with their text.
- **Polling** (#212): web timers only while the tab is visible; iOS lists only at home, a version check while the
  socket is down, no socket in the background.
- **Engine** (#216, by @amlw-agent): a loss order for a place that doesn't exist is refused (it could reach
  `Object.prototype` on the server). The generated `engine.js` is rebuilt here, not taken from the fork.
- **Compatibility:** migrations 14 to 16 only add; an older server still runs on the new schema. Older app builds get
  the whole diary and keep their email on/off switch.

- [ ] Gates on the release commit: parity, web build, Docker build, `scripts/ci-ios.sh`, balance (C)
- [ ] Staging: migrations, a two-player game with undo, diary tail, a 0.3.0 build against it, push-first emails,
  moderation, static headers, rate limits (C, J for the phones)
- [ ] One PR to main with the tested tree; production health (C)
- [ ] Internal TestFlight 0.3.1 (C)

## Candidate 2 for 0.3.0 (local only, not approved to ship)

Branch `release/0.3.0-rc2` (local; nothing pushed, no PR, nothing merged into main). It is candidate 1 (dfb3400) plus
#185, #190, #186, #192, #194, #184, #195 (and the (a+) stretched-letters change), #197, #198 and #199, the iOS
catch-up after an in-flight move (R4), and these fixes: blocks against everyone in a game (Open games, Find a game,
every join), the host's Remove for a player they blocked in a lobby (P1), other players' account ids replaced by
per-viewer references (P3), no push to a device whose sign-in has expired (R1), and a reinstall on iOS no longer
signed in from the Keychain (R3). P1 to P4, R1 and R3 were decided by the orchestrator under John's goal and are
reversible. The candidate report (scratchpad agent-rc2/report.md) lists the commits, tests and gates.

**Still John's decision (none of these is approved, and the candidate doesn't depend on any of them):**
- [x] B2: suspensions are deleted 90 days after they end (John approved 19 Dec 2026; BAN_RETENTION_PURGE=1 on staging
  and production).
- [x] Removed messages' originals are deleted 90 days after the removal (John approved 19 Dec 2026; MODERATION_PURGE=on
  on staging and production).
- [ ] Deleting push tokens of expired sign-ins (R1 stops sending; deleting would be a retention change). Not approved.
- [ ] Chat after account deletion: messages stay in their games (unchanged from candidate 1).
- [ ] Community rules wording: "There is zero tolerance for objectionable content and abusive players." in
  `docs/COMMUNITY.md` is the draft's wording, kept as it is, and is **not approved policy**.
- [x] App Privacy label: the four rows below (Emails or Text Messages, Contacts, Other Diagnostic Data, Customer Support)
  are declared (orchestrator decision under John's goal, 19 Dec 2026, following Apple's definitions) and in the manifest.
- [x] Chat hiding on a block stays one-way: the blocker stops seeing the blocked player's chat; the blocked player still
  sees the blocker's (orchestrator decision, reversible; pinned by blocks-everywhere.test.ts). Policy, rules and app
  text say so.
- [x] The iOS top bar behind the battle board and the game's dialogs (orchestrator decision, reversible: option 1).
  While anything covers the game (the battle board or a battle scene, the research result, a move-on confirmation such
  as "Buy nothing this turn?", the community-rules notice) the top bar's controls, the unfolded Duo's rail and the folded
  cover's status menu (war records, chat, settings) are not drawn; a same-size, accessibility-hidden placeholder keeps
  the layout still. Visible difference: behind the dim backdrop of those dialogs the bar shows no icons. The ci-ios.sh
  screenshots (solo and battle) open on Japan's research step with nothing over the game, so they don't show it and
  are unchanged. BattleBoardModalUITests checks the bar is unreachable behind the battle board, the purchase
  confirmation and the research result, and back afterwards. The folded Duo isn't on a simulator in the gate.

## 0. Blockers to decide first
- [x] **Licensed soldier model:** decided (J): the beta has no 3D battle scene at all (`ENABLE_3D_BATTLES = false` in bridge.ts and web view.ts), and the build is made without `pnpm assets:fetch`. Re-enable only after the licence is sorted.
- [x] DEVELOPMENT_TEAM K2D5T4JT6T confirmed as the paid team (J).

## 1. Apple accounts (J)
- [ ] Accept all agreements: App Store Connect > Business > Agreements (Free Apps agreement is enough for a free beta; tax/banking only needed for paid apps or IAP).
- [ ] Two-factor auth on the Apple ID; Xcode signed in under Settings > Accounts.

## 2. Code readiness (C)
- [x] Bundle id `com.johntyler.irontide`, landscape only, iPhone + iPad, iOS 18 minimum
- [x] 1024x1024 app icon, no transparency
- [x] `ITSAppUsesNonExemptEncryption = false` (no custom crypto), category Board Games
- [x] Network use is the Iron Tide server only (online play, gameplay sharing). Permission prompt: notifications, asked after signing in (see "Online play" below)
- [ ] Version and build: `MARKETING_VERSION` is 0.3.0 on the release candidate (`apps/ios/project.yml`). App Store Connect
  needs only the version and build **pair** to be unique: it has 0.2.0 (7) and (8) in Testing and no 0.3.0, so 0.3.0 (8)
  is not by itself a collision, and `CURRENT_PROJECT_VERSION` is not bumped for that reason. Before uploading to
  TestFlight, check the final archive's version and build against App Store Connect, including any uploads made after
  this note.
- [ ] Release archive builds clean with Xcode 27 (check current SDK floor on Apple's news page before upload)
- [x] Privacy manifest (`apps/ios/IronTide/Resources/PrivacyInfo.xcprivacy`): required-reason API UserDefaults (CA92.1), and the collected data types in the App Privacy label below (checked against the code 2026-12-19)
- [x] Since 0.3.4 the app links Google's sign-in SDK (GoogleSignIn-iOS 10, with AppAuth, GTMAppAuth, AppCheckCore, GoogleUtilities and GTMSessionFetcher), which ship their own privacy manifests. Check the archive's privacy report (Xcode Organizer > Generate Privacy Report) before upload; the App Privacy label's data types don't change (Google sign-in gives us the same email, name and user id as Apple)
- [ ] Parity list clear (`pnpm parity`, docs/PARITY.md)

## 3. App Store Connect record (J, C guides)
- [ ] Apps > + > New App: iOS, name "Iron Tide" (must be unique; have 2 backups), primary language English (U.S.), bundle id `com.johntyler.irontide` (register it first at developer.apple.com > Identifiers if it is not in the list), SKU `irontide-ios`
- [ ] App Information: category Games > Board; age rating questionnaire (answers below)
- [ ] App Privacy: the label below (data is collected; none of it is used for tracking)
- [ ] Privacy policy URL: https://irontide1942.com/privacy (served by the game server from `docs/PRIVACY.md`)
- [ ] Support URL: https://irontide1942.com
- [ ] Community rules live before any build that links them: production serves https://irontide1942.com/community (from `docs/COMMUNITY.md`; `curl -sI` returns 200) BEFORE an iOS build with the sign-in line, About link or notice is uploaded to TestFlight. The web is served by the same server, so one deploy covers it. The rules' "zero tolerance" sentence is pending John's decision (above).

## 4. TestFlight test information (needed for external testing)
- [ ] Beta app description, What to Test, feedback email, privacy policy URL, review contact (name, phone, email), review notes (drafts below)
- [ ] Beta license agreement: Apple default is fine
- [ ] EU DSA trader status: answer "not a trader" for the free beta (J, decided 2026-12-15; revisit before commercialising, then declare as trader)
- [ ] Export compliance: answered by the Info.plist key; answer "No" if asked

### Beta App Description (draft)

> Iron Tide is an original World War II grand-strategy board game for iPhone, iPad and the web. Command one or more of the great powers on a world map: build armies, fleets and air forces, research breakthroughs, and fight for the territories that decide the war.
>
> Play solo against the CPU with no account, pass-and-play on one device, or play online. Online play runs on the Iron Tide server: sign in with Apple, with Google, or with a code we email you. Add friends by handle, create a game and invite them, or tap Find a game to join an open game. Games are turn-based with a turn timer, so a war can run over days. Chat covers your alliance and the whole table, and notifications tell you when it's your turn, when you're invited and (if you choose) when someone writes in chat. Online games work across devices: start a turn on your iPhone and finish it in a browser.
>
> This is an early beta. Please report confusing rules, crashes, balance problems and anything odd in online play.

### What to Test (draft)

> - Sign in with Apple (Home > Sign in to play online). Try hiding your email.
> - Find a game, or New online game > Create game, then Start now so the CPU plays the empty sides.
> - Open games: create a game with Public game on and check another account sees it under Open games and can join a side; check Find a game says your handle will be listed before you press it.
> - Add a friend by @handle, invite them to a game, and check it starts when every side has a player.
> - Make moves; if you can, sign in at https://irontide1942.com with the same account and check your turn shows up there within a few seconds.
> - Chat: team chat and global chat. Long-press a message to Report or Block. Check the chat notification switches under Account > Notifications.
> - Open games and the lobby: Report (the host's name, the game's name or something else) and Block host. Account > Blocked players lists who you blocked; Unblock there.
> - Notifications: allow them when asked, then check that "Your turn", invitation and chat notifications arrive.
> - Solo play against the CPU, and resuming a solo game after quitting the app.
> - Account: change name, handle and avatar; sign out and back in; Delete account.
> - Anything confusing in the rules, balance, layout on your device (landscape only), or crashes.

### Beta App Review notes (draft)

> **Sign-in.** Solo play against the CPU needs no account: Home > New solo or hotseat game. Online play uses **Sign in with Apple** on the sign-in screen. It works with any Apple ID and creates an account on first use, so there is no demo account. (Players can also sign in with a 6-digit code sent to their email.)
>
> **Start a game quickly.** On Home, tap **New online game > Create game**, then in the lobby tap **Start now, CPU plays the empty side**. The game starts at once against the CPU. **Find a game** also works: if no one is waiting, it opens a public game where you are host and can tap Start now the same way. The app is landscape only on iPhone and iPad.
>
> **Chat safety (guideline 1.2).** A word filter on the server rejects messages with offensive language, and display names, handles and game names that contain it; names stored before the filter are shown starred out to other players. In a game's chat, long-press any message for **Report message** (with an optional reason) or **Block**. The **Safety** (shield) menu in chat blocks anyone at the table and lists blocked players, as does **Account > Blocked players**. In Open games and a game's lobby, **Report** and **Block host** sit on each game. A blocked player's chat is hidden on every device, any friendship ends, they can't find you by handle or send you friend requests or invitations, and neither of you can join a game the other is in, including through Find a game. A moderator can remove a single message or show a neutral name in place of an offensive one. A report is stored on our server and emailed, with the message and its context, to moderation@irontide1942.com.
>
> **Account deletion.** Online > **Account** (person icon, top left) > **Delete account**. Type your handle to confirm. Deletion is immediate. A suspended player, who can't sign in, gets **Delete my account** on the sign-in screen instead.
>
> **Contact.** support@irontide1942.com

## 5. Archive and upload (C does the build; J may need to sign in)
- [ ] iOS gate on the release commit: `scripts/ci-ios.sh --release` passes on the Mac (build, tests and screenshots on
  iPhone Duo folded and open, Pro, Pro Max and iPad). GitHub's iOS workflow runs the quick gate and is not a substitute.
- [ ] `pnpm ios:assets`, then archive Release for "Any iOS Device" and upload to App Store Connect (Xcode Organizer or `xcodebuild -exportArchive`)
- [ ] Wait for processing (10 to 30 min); the build appears in TestFlight

## 6. Testing
- [ ] Internal testing first (up to 100 App Store Connect users, no review): add John and any team members. External submission and the public link wait until internal testing passes.
- [ ] External group (after internal testing passes): create group, add build, submit for Beta App Review (usually under 24h, but some 2026 reports of multi-day waits and a "Beta Contract missing" error that Apple Support has to clear)
- [ ] Enable a public link (after internal testing passes), set tester limit, share it

## 7. Screenshots (only needed for App Store / unlisted, not TestFlight)
- [ ] Per Apple's screenshot specification page: 6.9" iPhone (1320x2868 portrait, so landscape 2868x1320) and 13" iPad (2064x2752, landscape 2752x2064). C captures from simulators.

## 8. Later: unlisted App Store release
- [ ] Complete the App Store version page, submit for App Review (guideline 4.x/5.x risks: war theme is fine for a game; make sure no copied branding)
- [ ] J (account owner) submits the Unlisted App Distribution request form at developer.apple.com/support/unlisted-app-distribution, after the app is submitted
- [ ] Distribute the resulting direct link

## Deploy rule
After any merge to main: republish the preview artifact, pull main in ~/AA1942, reinstall on John's devices.

## Online play (our server): setup and checks
Online play runs on the Iron Tide server (docs/SERVER.md): Debug builds use staging, Release builds production.
- [ ] (C) After `xcodegen`, confirm Sign in with Apple and Push Notifications are on the app id (automatic signing with `-allowProvisioningUpdates` adds them) and that `IronTide.entitlements` has `com.apple.developer.applesignin` and `aps-environment`.
- [x] (J) Push: APNs key set on the Railway production service (`APNS_KEY_ID`, `APNS_TEAM_ID` K2D5T4JT6T, `APNS_KEY`).
- [x] (J) Email: Resend settings and `MODERATOR_EMAIL` set on Railway production (see SERVER.md), so email sign-in codes, turn emails and report emails go out.
- [ ] (Mac thread) On TestFlight builds, check: Sign in with Apple, a friend request between two accounts, an invitation into a lobby, the game starting when both sides join, a move on the phone appearing in a browser signed in as the other player within a few seconds, chat both ways, Report and Block, finishing a turn on the web that was started on the phone.
- [ ] Enter the App Privacy label below in App Store Connect; keep it, `docs/PRIVACY.md` and `PrivacyInfo.xcprivacy` in step.

## Android signing (prepared 2026-12-20; no store build yet)
Package `com.johntyler.irontide`. Play App Signing: Google holds the app signing key, and we sign uploads with an
upload key, which Google can reset if it is lost. Fingerprints are public; keys and passwords never go in this repo.

- **Upload key (J):** a PKCS12 keystore, alias `upload`, RSA 4096, made by John on 2026-12-20 with
  `~/iron-tide-android-upload-key.sh` (openssl). John keeps the file and its password in his password manager.
  The GitHub environment `release` holds the same key; it accepts only `main` and needs John's approval. Its secrets are
  `ANDROID_UPLOAD_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`, which
  `android-release.yml` reads. Only the repo owner can set environment secrets.
  - SHA-1: `30:D4:84:81:26:6E:BF:82:65:CD:B0:D1:C3:D5:C0:42:DE:B3:29:0D`
  - SHA-256: in John's password manager. To print it, pipe the password into
    `openssl pkcs12 -in iron-tide-upload.p12 -nokeys -passin stdin | openssl x509 -noout -fingerprint -sha256`.
- **App signing key (Google):** its SHA-1 and SHA-256 show in Play Console (App integrity → App signing) after the first
  upload. Add them here then.
- **Google sign-in:** each signing certificate needs its own Android OAuth client in Google Cloud project
  iron-tide-518212: package `com.johntyler.irontide` plus that certificate's SHA-1. The app itself asks Google for a token
  for the web client ID from `/auth/config`.
  - [x] Upload key client (for builds installed outside Play), "Iron Tide Android (upload key)", created 2026-12-20:
    `220934040701-kks8pten0kl8mlso8grcj9cm33jfqbj7.apps.googleusercontent.com`
  - The consent screen is in **Testing** (0 test users on 2026-12-20). Until it is published, only test users (and,
    in practice, the project's owners) can sign in with Google on any platform.
  - [ ] App signing key client, after the first Play upload (for builds from Google Play)
  - Debug builds: each developer's debug key needs its own client, or a separate test project.
- **Firebase App Distribution (CI WIF, created by `@amlw-agent` on 2026-12-21):** signed release APKs can be pushed
  directly to tester groups from `Actions → Android Release Build` (`distribute: true`) without static GCP keys or
  GitHub build artifacts.
  - Pool & provider: `projects/220934040701/locations/global/workloadIdentityPools/github-actions/providers/iron-tide`
  - Service account: `github-ci@iron-tide-518212.iam.gserviceaccount.com` (`roles/firebaseappdistro.admin` only,
    `roles/iam.workloadIdentityUser` bound strictly to
    `principal://iam.googleapis.com/projects/220934040701/locations/global/workloadIdentityPools/github-actions/subject/repo:johntylernyc@98492584/iron-tide@1492999166:environment:release`).
    The repo uses GitHub's immutable OIDC subject (`use_immutable_subject: true`, see
    `gh api repos/johntylernyc/iron-tide/actions/oidc/customization/sub`), so `sub` carries the owner and repo IDs. The
    plain `repo:johntylernyc/iron-tide:…` form never matches: it gave a 403 on `getAccessToken` in the first run
    (2026-12-22). The binding was corrected that day with @johntylernyc's OK.
  - Provider `attributeCondition`:
    `assertion.repository_owner_id == '98492584' && assertion.repository_id == '1492999166' && assertion.repository == 'johntylernyc/iron-tide' && assertion.ref == 'refs/heads/main' && assertion.ref_type == 'branch' && assertion.environment == 'release'`
  - App ID: read automatically from `ANDROID_GOOGLE_SERVICES_JSON` (or the `release` environment variable
    `FIREBASE_ANDROID_APP_ID` if `google-services.json` is not configured).
  - Commands to recreate the GCP resources in project `iron-tide-518212` (`220934040701`):
    ```sh
    PROJECT_ID="iron-tide-518212"
    PROJECT_NUMBER="220934040701"
    POOL_ID="github-actions"
    PROVIDER_ID="iron-tide"
    SA_NAME="github-ci"
    SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
    PROVIDER_AUD="https://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"

    gcloud iam service-accounts create "$SA_NAME" \
      --project="$PROJECT_ID" \
      --display-name="Iron Tide GitHub CI"

    gcloud projects add-iam-policy-binding "$PROJECT_ID" \
      --member="serviceAccount:${SA_EMAIL}" \
      --role="roles/firebaseappdistro.admin" \
      --condition=None

    gcloud iam workload-identity-pools create "$POOL_ID" \
      --project="$PROJECT_ID" \
      --location="global" \
      --display-name="GitHub Actions"

    gcloud iam workload-identity-pools providers create-oidc "$PROVIDER_ID" \
      --project="$PROJECT_ID" \
      --location="global" \
      --workload-identity-pool="$POOL_ID" \
      --display-name="Iron Tide Repo Release" \
      --issuer-uri="https://token.actions.githubusercontent.com" \
      --allowed-audiences="$PROVIDER_AUD" \
      --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id,attribute.environment=assertion.environment,attribute.job_workflow_ref=assertion.job_workflow_ref" \
      --attribute-condition="assertion.repository_owner_id == '98492584' && assertion.repository_id == '1492999166' && assertion.repository == 'johntylernyc/iron-tide' && assertion.ref == 'refs/heads/main' && assertion.ref_type == 'branch' && assertion.environment == 'release'"

    gcloud iam service-accounts add-iam-policy-binding "$SA_EMAIL" \
      --project="$PROJECT_ID" \
      --role="roles/iam.workloadIdentityUser" \
      --member="principal://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/subject/repo:johntylernyc@98492584/iron-tide@1492999166:environment:release"
    ```
- Contributors don't need the upload key. Debug builds use Android's automatic debug key. A release-style build can be
  signed locally with a contributor's own test key, and pull-request builds are unsigned.

## App Privacy label (checked against candidate 2's code, 2026-12-19; Google's sign-in SDK added in 0.3.4, 2026-12-20)

Data is collected: **Yes**. Used for tracking: **No** (no ad SDKs, no tracking domains, `NSPrivacyTracking` false in our manifest and in every bundled SDK's). Every type below is linked to the user and none is used for tracking. The manifest (`apps/ios/IronTide/Resources/PrivacyInfo.xcprivacy`) declares the eleven types the app itself collects. The four rows marked **SDK** are what Google's sign-in SDK (GoogleSignIn-iOS 10) declares in its own manifest for a player who chooses Sign in with Google; Apple counts data a third-party SDK collects through the app, so App Store Connect lists them too. The SDK's other declared types (Name, Email Address, User ID, Device ID) are rows the label already has, with the same or fewer purposes. AppAuth, GTMAppAuth, GTMSessionFetcher and GoogleUtilities declare no collected data (only UserDefaults reasons).

| Category > type | Collected | Linked | Tracking | Purposes | What it is (code) |
| --- | --- | --- | --- | --- | --- |
| Contact Info > Email Address | Yes | Yes | No | App Functionality | `users.email`, `identities.email`: sign-in, turn and invitation emails (`auth.ts`, `games.ts`, `lobby.ts`); the address with the hashed latest sign-in code in `email_codes`, and `outbox.to_email` when no mail provider is set (`auth.ts`, `mailer.ts`); a SHA-256 of the verified address in `ban_identities` while an account is suspended (`moderation.ts`) |
| Contact Info > Name | Yes | Yes | No | App Functionality | `users.name`, shown to other players (filtered, `names.ts`); a moderator's neutral name in `users.shown_name` / `name_overrides` (`names.ts`) |
| Identifiers > User ID | Yes | Yes | No | App Functionality, Analytics | account id (no longer sent to other players: each gets a per-viewer reference, `refs.ts`), handle (starred out for others when the name filter flags it; a moderator's neutral handle in `users.shown_handle`), Apple/Google `sub` (`identities`; a SHA-256 of it in `ban_identities` when suspended), a SHA-256 of each Apple/Google ID token used to delete a suspended account until it expires (`used_id_tokens`), the encrypted Sign in with Apple refresh token once revocation is configured (`apple_tokens`, `apple.ts`), and `users.analytics_id`, the gameplay id the server can map to the account (`migrations.ts` 3, `analytics.ts`) |
| Identifiers > Device ID | Yes | Yes | No | App Functionality, Analytics | APNs push token in `devices`, linked to the account and sign-in (`push.ts`; nothing is sent once that sign-in has expired); random install id sent with signed-out local-game uploads, `analytics_games.install_id`, **linked** (a persistent per-device identifier; the manifest already declares Device ID as linked) (`analytics.ts`, `SoloSharing.swift`, `telemetry.ts`) |
| User Content > Gameplay Content | Yes | Yes | No | App Functionality, Analytics | online games, profile record, gameplay analytics with platform and app version (`games.ts`, `profile_wars`, `analytics.ts`) |
| User Content > Other User Content | Yes | Yes | No | App Functionality | game names (listed with the host's and players' handles under Open games for public games, `lobby.ts`), chat reports and reports about names and games with their email delivery state and moderator status (`engine.ts` applyChat, `safety.ts`, `moderation.ts`), the originals of chat messages a moderator removed (`hidden_messages`, `chat-moderation.ts`) |
| Usage Data > Product Interaction | Yes | Yes | No | Analytics | time into the turn of each online move and undo marks (`analytics_actions.ms_into_turn`, `undone`) |
| User Content > Emails or Text Messages | Yes | Yes | No | App Functionality | in-game chat (team and world channels), stored in `games.state.chat`, sent through APNs as chat notifications, kept after account deletion (`games.ts`). Apple: in-app messaging between users "Declare emails or text messages". In the manifest.; chat would then leave Other User Content |
| Contacts > Contacts | Yes | Yes | No | App Functionality | the in-app social graph: `friendships`, friend requests, `game_invites`, `blocks` (`lobby.ts`, `safety.ts`); not the device address book. In the manifest. |
| Diagnostics > Other Diagnostic Data | Yes | Yes | No | App Functionality | Railway's edge request logs (IP address, user agent with app build and OS, path, status, timing, size; outside our code), our request log (method, redacted path, status, request id), the sign-in's device kind and platform, the app version on uploads. In the manifest. |
| Contact Info > Phone Number (**SDK**) | Yes | Yes | No | App Functionality | Google's sign-in SDK, for a player who chooses Sign in with Google (GoogleSignIn-iOS `PrivacyInfo.xcprivacy`). Iron Tide's server never receives a phone number |
| Location > Coarse Location (**SDK**) | Yes | Yes | No | App Functionality | Google's sign-in SDK, during Sign in with Google (Google's own sign-in checks). Iron Tide never asks for or stores a location |
| Usage Data > Other Usage Data (**SDK**) | Yes | Yes | No | Analytics | Google's sign-in SDK, during Sign in with Google |
| Other Data > Other Data Types (**SDK**) | Yes | Yes | No | App Functionality, Analytics | Google's sign-in SDK, during Sign in with Google |
| User Content > Customer Support | Yes | Yes | No | App Functionality | support and moderation email (the app only opens `mailto:`), matched to accounts for deletion requests and name appeals (`AboutView.swift`, `moderation.ts` delete-account, `appeal.ts`). In the manifest. |

Not collected: Physical Address, Other Contact Info, Health and Fitness, Financial Info, Precise Location, Sensitive Info, Photos or Videos, Audio, Browsing History, Search History, Advertising Data, Crash Data, Performance Data, Purchases. (Phone Number, Coarse Location, Other Usage Data and Other Data are collected only by Google's sign-in SDK, since 0.3.4.) (Contacts, Emails or Text Messages, Other Diagnostic Data and Customer Support are proposed above, pending John's decision.)

Candidate 2 adds no declared category or purpose: moderator name overrides (Name, User ID), removed messages' originals and the moderation audit (Other User Content; the audit holds ids, categories and the moderator's label), reports about names and games (Other User Content), one-use ID-token hashes (User ID), ban categories and notes (with the suspension, App Functionality), per-viewer references instead of other players' account ids (less data shared, not more), the community-rules notice and the web's unsent moves (kept on the device only, not collected). The 90-day purges of ended suspensions and of removed messages' originals are not active and not approved; the label doesn't depend on them.

Judgement calls for John (the code doesn't settle them): the platform and app version stored with solo gameplay uploads (Gameplay Content, or Other Diagnostic Data if that row is adopted); the sign-in's device kind ("iPhone", "iPad", "Browser") (part of sign-in, or Other Diagnostic Data). Evidence per statement: candidate 2's privacy audit (`scratchpad/agent-rc2/privacy-audit.md`).

## Age rating answers (John chose 16+, 19 Dec 2026)

Evidence: scratchpad age-rating study (Apple's definitions quoted; battles on about 75% of turns in a recorded bot war;
the 2D battle board shows soldier, tank, aircraft and ship sprites firing, with explosions and no blood; battle scenes
are on by default and can be skipped or turned off; 3D battles are switched off in code).

| Question | Answer | Why |
| --- | --- | --- |
| Cartoon or Fantasy Violence | None | Historical-looking units, not cartoon or fantasy |
| Realistic Violence | **Infrequent** | John's call: the pieces are miniature game tokens and scenes can be turned off. The frequency evidence points to Frequent (18+); a reviewer may ask |
| Prolonged Graphic or Sadistic Realistic Violence | None | No blood or gore; destroyed units dim, aircraft spin out, ships sink |
| Guns or Other Weapons | Frequent | Rifles, tank and naval guns, artillery, bombs and torpedoes fire in every battle |
| Mature or Suggestive Themes | Frequent | The whole game is set in WWII with real nations ("war or political strife") |
| Profanity or Crude Humor | Infrequent | The app's own text is clean; strangers can chat (filtered, Report and Block) |
| Horror/Fear, Alcohol/Tobacco/Drugs, Sexual Content or Nudity (both), Medical, Health or Wellness | None | No such content |
| Simulated Gambling, Gambling, Loot Boxes | None / No | Dice are a rule; nothing is wagered; no purchases |
| Contests | Frequent | Head-to-head skill matches between players with a kept win/loss record (no leaderboards) |
| Unrestricted Web Access | No | The only web view shows the war report made on the device |
| User-Generated Content | Yes | Chat, display names, handles and game names are visible to other players |
| Messaging and Chat | Yes | In-game chat, including with strangers from Find a game and public lobbies |
| Social Media, Advertising, Shared Location, Parental Controls, Age Assurance | No | None in the app |

Resulting rating: **16+** (Frequent mature themes; Infrequent realistic violence). Revisit if battles become more vivid
or 3D battles are switched back on (the licensed soldier model shows soldiers thrown by explosions).

Safety features to name where asked: a word filter on chat, names and game names; Report and Block on web and iOS;
reports are stored and emailed to moderation@irontide1942.com.

## Chat safety (App Store guideline 1.2)
Word filter (`packages/engine/src/data/wordfilter.json`, shared by web, iOS and the server; the server also applies it to display names, handles and game names, `apps/server/src/names.ts`). Report: long-press a message > Report message; it goes to the server, is stored and emailed to the moderator (MODERATOR_EMAIL, moderation@irontide1942.com). Block: Chat > Safety > Block, or long-press a message (iOS); the actions button on a message (web); Block host in Open games and the lobby (both). Blocks are kept on the server, so the blocked player's chat is hidden from the blocker on every device and neither can friend or invite the other, or join or be matched into a game the other is in: a block with anyone seated counts, not only the host (`safety.ts` NO_BLOCK_IN_GAME, `lobby.ts` seatPlayer, `games.ts` per-power join). Report about a game or its host: Open games and the lobby (#192). Blocked players: Account (web and iOS) and the chat's Safety menu (iOS).
- [ ] (J) App Store Connect > App Information / TestFlight: feedback email support@irontide1942.com, contact name John Tyler. Beta App Review contact info also asks for a phone number (seen only by Apple reviewers, never shown to testers).
- [ ] Review notes: use the draft above (where Report and Block are, what happens to a report, solo play needs no account; online play with the two review accounts in Sign-in information (docs/SERVER.md "App Review accounts"), or Sign in with Apple with any Apple ID).

## Before general availability (multiplayer)
- [x] Push notifications set up in production (APNs key above).
- [ ] Spectators are not built.
- [x] Find a game pairs strangers: John chose to keep it open and listed under Open games, with a disclosure next to the button naming the handle that will be shown (#189). Public lobbies from New online game are opt-in (#181).
- [ ] Moderator tools are operator-only commands on the server (`node server.mjs moderation ...`, docs/SERVER.md "Moderation"): list and resolve reports, ban and unban (sessions revoked, seats handed over, sign-in refused for the same Apple, Google or email identity), and delete a suspended player's account on an emailed request. Candidate 2 adds removing a single chat message (`hide-message`, #186) and neutral names (`override-name`, #192). Still missing: any in-app moderator role.
