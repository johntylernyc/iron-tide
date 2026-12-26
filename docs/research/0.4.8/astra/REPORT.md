# Iron Tide 0.4.8 balance run
2026-12-25 · Astra · 21:21 EST · [Machine-readable results](summary.json) · [Ranked 0.4.9 backlog](backlog-049.md)

## Summary

- **Keep P4-S on 101f0a35.** The two independent full-rules holdouts yielded 1,358 Axis wins, 1,135 Allied wins and seven draws. Axis won **54.47% of decisions** (95% Wilson 52.51–56.42%).
- The point estimate meets 50–55%. The interval extends above 55%. Both blocks met the agreed 47–58% release band.
- Main 1a051680 was 73.59% Axis with research. The combined bot improved both coalitions in separate matched tests.
- The setup adds seven infantry across Moscow, the Urals, Siberia and Egypt. Moving two from the Far East bonus to Siberia cut R4 Moscow losses from 116 to 16 on 400 frozen-bot seeds.
- The remaining Axis advantage comes from leading on points at the turn limit. When points were tied, the income decision favored the Allies.
- Research off was 66.4% Axis. This recommendation covers research **on** with all national advantages.
- Integrated and release five-seat games finished 6–3 in Axis–Allies order. Early coordinated Axis wins remain possible. This small series cannot establish skilled-player balance.

## Bot runs

All dates are 2026-12-25. A identifies Astra's codex.db, C Claude's balance.db. Both holdouts used the built-in setup and matching ruleset 6a10bd78. Coverage was verified by seed. Neither overlaps tuning seeds 1–1500.

| Block | Seeds | Axis | Allies | Draws | Axis among decisions, Wilson 95% |
|---|---|---:|---:|---:|---|
| C219 | 20001–21500 | 812 | 682 | 6 | 54.35% [51.82, 56.86] |
| A29 + A30 | 30001–31000 | 546 | 453 | 1 | 54.65% [51.56, 57.72] |
| Combined | disjoint | 1,358 | 1,135 | 7 | 54.47% [52.51, 56.42] |

**Where the 223-win Axis margin came from**

| Ending | Axis | Allies | Draws | Margin | Axis % |
|---|---:|---:|---:|---:|---:|
| Ten points by R8 | 63 | 82 | 0 | −19 | 43.45 |
| Ten points later | 521 | 501 | 0 | +20 | 50.98 |
| Limit, unequal points | 650 | 374 | 0 | +276 | 63.48 |
| Limit, equal points | 124 | 178 | 7 | −54 | 41.06 |

The two threshold groups combined were 50.04% Axis. At the limit the rate was 58.37%. This is descriptive because the way a game ends depends on its course. C220 turned off research on the first 1,000 C219 seeds. That added 12.36 ±3.87 Axis points over 995 matched decisions. The same comparison on main gave 6.42 ±3.66 over 997.

### Run ledger

The game count includes draws. Rates exclude draws and errors. The ± column is a normal 95% half-width in percentage points. Δ uses paired decisions against C189 for main variants and strength tests, A21 for working-bot setups, and C213 for frozen setups. A dash means no comparison or no qualifying games. In strength tests the named coalition used the candidate. Capital columns count the percentage of valid games with any fall. By R8 and Limit are Axis win percentages in those groups. R≤5 is the percentage of R4 Russia income observations at five or less. Gap is the median richest minus poorest seat income across complete R8 sets, measured at each seat's own turn end.

| Run and build | Variant or candidate side | Games | Axis ±95% | Δ pp | Moscow | Berlin | By R8 | Limit | R≤5 R4 | Gap R8 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A16 `1a051680` | main-off | 1000 | 79.3 ±2.5 | — | 58.1 | 0.0 | 89.2 | 73.8 | 15.4 | 37.0 |
| A17 `1a051680` | main-on | 500 | 74.8 ±3.8 | +0.0 | 58.4 | 0.8 | 86.2 | 71.0 | 13.5 | 35.0 |
| A18 `1a051680` | main-p3 | 300 | 58.2 ±5.6 | -19.7 | 35.0 | 1.7 | 35.7 | 56.6 | 4.0 | 32.0 |
| A19 `1a051680` | main-east | 300 | 70.0 ±5.2 | -7.7 | 46.3 | 1.0 | 79.0 | 69.3 | 7.4 | 33.0 |
| A20 `1a051680` | main-p4 | 300 | 54.9 ±5.6 | -22.7 | 34.7 | 1.3 | 50.0 | 55.8 | 2.7 | 31.0 |
| A21 `daa35f27` | landB-stock | 300 | 81.9 ±4.4 | — | 56.7 | 0.7 | 91.2 | 77.4 | 17.0 | 38.0 |
| A22 `daa35f27` | landB-p4 | 300 | 62.2 ±5.5 | -19.5 | 51.3 | 1.7 | 54.5 | 60.5 | 20.8 | 30.0 |
| A23 `daa35f27` | landB-p4-rank | 700 | 61.6 ±3.6 | — | 53.1 | 2.6 | 51.2 | 60.4 | 23.1 | 31.0 |
| A24 `daa35f27` | landB-trim | 300 | 67.8 ±5.3 | -13.7 | 55.0 | 1.3 | 90.9 | 59.3 | 17.8 | 32.0 |
| A25 `6815f448` | rc1-p4s-anatolia | 400 | 57.0 ±4.8 | -25.1 | 37.0 | 1.8 | 43.5 | 58.3 | 3.8 | 33.0 |
| A26 `6815f448` | rc1-p4s-india | 400 | 49.2 ±4.9 | -32.5 | 34.0 | 2.8 | 29.2 | 54.5 | 3.8 | 30.0 |
| A27 `6815f448` | rc1-p4 | 400 | 61.0 ±4.8 | -20.8 | 54.8 | 1.2 | 31.6 | 57.5 | 24.9 | 31.0 |
| A28 `6815f448` | rc1-p4-trim | 400 | 67.8 ±4.6 | -14.3 | 56.0 | 1.0 | 71.4 | 65.8 | 23.3 | 33.0 |
| A29 `101f0a35` | HOLDOUT on 30001-30850 | 850 | 54.5 ±3.4 | — | 33.5 | 2.5 | 40.8 | 59.0 | 4.1 | 32.0 |
| A30 `101f0a35` | HOLDOUT on 30851-31000 | 150 | 55.3 ±8.0 | — | 33.3 | 1.3 | 58.3 | 58.3 | 4.7 | 30.0 |
| C189 `1a05168` | baseline main research on | 1050 | 73.6 ±2.7 | — | 58.1 | 0.7 | 87.7 | 69.5 | 13.6 | 35.0 |
| C190 `66972fa` | uk-c1@004d62e Allies | 300 | 84.3 ±4.1 | +6.7 | 71.0 | 1.0 | 97.4 | 72.0 | 41.7 | 39.0 |
| C191 `29d3c22` | us-c1@1f7ad36 Allies | 300 | 75.0 ±4.9 | -2.7 | 57.3 | 1.3 | 90.5 | 69.3 | 15.6 | 35.0 |
| C192 `2d789fe` | uk-c12@6e3f905 Allies | 400 | 85.8 ±3.4 | +9.8 | 69.8 | 0.2 | 96.6 | 75.5 | 37.6 | 38.0 |
| C193 `1a05168` | p1-russia | 300 | 49.5 ±5.7 | -28.1 | 31.0 | 3.3 | 20.0 | 56.5 | 1.3 | 31.0 |
| C194 `1a05168` | p2-russia-egypt-india | 300 | 36.3 ±5.4 | -41.3 | 23.3 | 2.7 | 14.3 | 43.4 | 0.7 | 28.0 |
| C195 `a5018a8` | landings@81e16a8 Allies | 300 | 71.0 ±5.1 | -6.7 | 56.3 | 2.0 | 80.8 | 68.2 | 16.7 | 34.0 |
| C196 `a5018a8` | landings@81e16a8 Axis | 300 | 65.3 ±5.4 | -12.3 | 43.3 | 1.7 | 44.4 | 63.9 | 7.4 | 31.0 |
| C197 `1579e03` | us-c12@dda1f10 Allies | 300 | 79.6 ±4.6 | +1.7 | 60.7 | 0.3 | 87.5 | 72.0 | 28.2 | 40.0 |
| C198 `5bdcc0b` | landings-b@daa35f2 Axis | 300 | 82.3 ±4.3 | +4.7 | 62.3 | 0.7 | 87.2 | 74.3 | 15.1 | 38.0 |
| C199 `5bdcc0b` | landings-b@daa35f2 Allies | 300 | 74.9 ±4.9 | -2.7 | 55.3 | 1.0 | 93.3 | 68.5 | 17.9 | 35.0 |
| C200 `a209db7` | loss-sea@4f8ce5c Allies | 300 | 73.7 ±5.0 | -4.0 | 56.0 | 1.3 | 84.2 | 69.7 | 16.5 | 35.0 |
| C201 `a209db7` | loss-sea@4f8ce5c Axis | 300 | 77.3 ±4.7 | -0.3 | 61.3 | 0.7 | 86.4 | 73.9 | 15.6 | 35.0 |
| C202 `29d3c22` | us-c1@1f7ad36 Axis | 300 | 77.7 ±4.7 | +0.0 | 58.7 | 1.3 | 87.5 | 72.2 | 15.6 | 34.0 |
| C203 `5bdcc0b` | landings-b@daa35f2 Axis | 100 | 80.8 ±7.8 | +9.1 | 55.0 | 0.0 | 100.0 | 70.9 | 14.4 | 38.0 |
| C204 `5bdcc0b` | landings-b@daa35f2 Allies | 100 | 67.0 ±9.2 | -4.0 | 47.0 | 0.0 | 75.0 | 61.2 | 9.4 | 36.0 |
| C205 `5bdcc0b` | B  p4s | 300 | 58.9 ±5.6 | — | 35.3 | 2.0 | 55.0 | 59.4 | 6.4 | 33.0 |
| C206 `a209db7` | loss-sea@4f8ce5c Allies | 100 | 70.0 ±9.0 | -1.0 | 48.0 | 1.0 | 57.1 | 68.8 | 13.4 | 34.0 |
| C207 `29d3c22` | us-c1@1f7ad36 Allies | 100 | 76.8 ±8.3 | +5.0 | 56.0 | 0.0 | 60.0 | 86.4 | 11.5 | 36.0 |
| C208 `a63668c` | capres@1a4b9a6 Allies | 300 | 75.7 ±4.9 | -2.0 | 53.0 | 1.0 | 91.3 | 75.2 | 14.9 | 35.0 |
| C209 `6815f44` | rc1@2086bb0 Allies | 400 | 69.2 ±4.5 | -6.8 | 53.2 | 2.2 | 83.3 | 65.5 | 14.1 | 34.0 |
| C210 `a63668c` | capres@1a4b9a6 Axis | 300 | 75.7 ±4.9 | -2.0 | 60.0 | 1.3 | 90.5 | 71.4 | 15.6 | 35.0 |
| C211 `6815f44` | rc1@2086bb0 Axis | 400 | 82.2 ±3.8 | +6.0 | 59.0 | 0.5 | 90.9 | 74.4 | 14.9 | 38.0 |
| C212 `a209db7` | loss-sea@4f8ce5c Axis | 100 | 72.0 ±8.8 | +1.0 | 54.0 | 1.0 | 80.0 | 77.5 | 11.5 | 37.0 |
| C213 `6815f44` | rc1@2086bb0 | 400 | 82.0 ±3.8 | +5.8 | 59.8 | 0.8 | 92.5 | 74.9 | 15.5 | 37.0 |
| C214 `6815f44` | p4s | 400 | 52.9 ±4.9 | -28.9 | 35.5 | 2.8 | 30.8 | 56.4 | 5.0 | 32.0 |
| C215 `6815f44` | p4sm | 400 | 55.7 ±4.9 | -26.3 | 33.8 | 3.2 | 39.1 | 59.8 | 3.8 | 32.0 |
| C218 `6815f44` | p4s | 1100 | 53.6 ±3.0 | — | 32.5 | 2.5 | 40.9 | 58.2 | 3.6 | 32.0 |
| C219 `101f0a3` | Holdout research on | 1500 | 54.4 ±2.5 | — | 31.9 | 2.2 | 42.9 | 58.0 | 4.0 | 32.0 |
| C220 `101f0a3` | Holdout research off | 1000 | 66.4 ±2.9 | — | 33.0 | 1.1 | 62.7 | 63.8 | 3.2 | 35.0 |

A17 reproduced all 500 common C189 game outcomes. C189 has 1,050 rows of 1,500 requested. C216 and C217 duplicated C215 and C214 and are excluded from the ledger. A23 extends A22 to 615/995 decisions, 61.81% [58.75,64.78]. C218 extends C214. The extra runs do not increase the paired baseline samples.

### Bot build review

The comparator invokes the previous bot for one coalition and the candidate for the other. A positive Axis delta favors the Axis candidate. A negative one favors the Allied candidate. These are changes in Axis win percentage points over C189 on common decisions. Results include extensions on seeds 301–400 where available.

| Candidate and code reviewed | As Allies | As Axis | Decision |
|---|---:|---:|---|
| UK purchase 004d62e, with escort 6e3f905 | C190 +6.67 ±6.30, C192 +9.75 ±5.27 | — | Reject. The escort package exposed Russia. German R3 Moscow attacks rose from 58 to 164 over 400 seeds. |
| US lift cap 1f7ad36, staging dda1f10 | C191+207 −0.75 ±4.20, C197 +1.67 ±5.83 | C202 cap 0 ±4.34 | Park. Ship reach must check ice and canals. Revisit with shipSteps from 2d89268 only if there is an actual shortage of cargo. |
| Initial landing planner 81e16a8 | C195 −6.67 ±5.58 | C196 −12.33 ±6.94 | Reject. Planning for a surviving land unit improved the Allied side but consumed Japan's land force. Siberia attacks vanished in the first 240 openings. |
| Neutral pickup revisions 6d3c2bb and fb0d7a0, landing B daa35f2 | C199+204 −3.01 ±5.24 | C198+203 +5.76 ±5.38 | Preserve Japanese pickups. The B planner allocates enough boats for a capture. At 300 Allied-side games, US amphibious attacks against at least twice the attacking value fell 251→10 and British 201→3. |
| Sea loss order 4f8ce5c | C200+206 −3.25 ±4.97 | C201+212 0 ±1.20 | Keep in the tested combination. Protect destroyer coverage, check deck availability. No independent strength claim. Leave land order f204218 out. |
| Capital reserve 1a4b9a6 | C208 −2.00 ±3.81 | C210 −2.00 ±2.61 | Defer. A strongest-enemy forecast misses consecutive threats. Claude also reported slower Russian turns. |
| Frozen combination 2086bb0 | C209 −6.75 ±5.45 | C211 +6.02 ±5.36 | Accept. Landings B and sea order with a forecast that falls back to default if the chosen order risks more carrier losses when a fighter needs a deck. No US cap. |

The two combination estimates exclude zero at nominal 95% on the tuning sample. Selecting among multiple candidates increases the chance of an optimistic estimate. The full-rules holdout tests the resulting balance. It does not independently repeat those strength comparisons.

The integration at ed6472bb adds checks that the selected transport can legally accept the load and reach a landing. At 101f0a35 the entire parsed rules data matched 6815f448 plus P4-S. In the release branch at 30baefe4 the only further change in packages/engine/src was version.ts. See exchange memos 16, 21 (Astra), 27, 35, 36, 39–44 and 53.

A paired timing check used the same 80 saved WATCH 16 positions, two passes alternating order after warmup. Both bot versions ran against the integrated engine. Mean process CPU per power turn inside botAction rose 77.43→92.75 ms, about 20%. With apply included it rose 100.56→116.14 ms. Britain had the largest relative planning change, 31.15→55.75 ms. One trajectory on this machine cannot predict a test runner timeout. See logs/timing048.json.

The local origin/main merge dcc37b4e has the tested P4-S data. The only files differing from 101f0a35 within packages/engine/src were speed.test.ts and version.ts.

## Agent games

Seed links open the observers' reviews. The first group used Claude seats, the second Astra seats. VP is Axis–Allies. All finished by holding at least ten at the round check except where the final score is below ten on both sides, which indicates the turn limit. Unfinished positions are excluded from records.

| Seed | Build and setup | Winner | Round | VP | Decisive play |
|---|---|---|---:|---:|---|
| [800](../../shared/048/claude/games/800/observer.md) | 1a05168 stock | Axis | 6 | 10–4 | German recapture of France after Japan took India. |
| [801](../../shared/048/claude/games/801/observer.md) | 1a05168 stock | Axis | 6 | 11–3 | Japan took Moscow and Germany recovered Italy. A failed US double landing left eleven. |
| [802](../../shared/048/claude/games/802/observer.md) | 1a05168 stock | Allies | 12 | 4–10 | Russia ended the game in Interior China after Berlin fell. |
| [803](../../shared/048/claude/games/803/observer.md) | 1a05168 P1 | Allies | 14 | 4–10 | Russian tanks took undefended Interior China on the final Allied turn. |
| [804](../../shared/048/claude/games/804/observer.md) | 1a05168 P1 | Allies | 13 | 4–10 | US Italy denied Japan’s R4 Egypt point. Britain held Berlin and Russia finished in India. |
| [805](../../shared/048/claude/games/805/observer.md) | 1a05168 P1 | Axis | 4 | 10–4 | Russia liberated Moscow R3. Japan took Egypt and Germany regained France and Moscow R4. |
| [806](../../shared/048/claude/games/806/observer.md) | 2086bb0 P4-S+M | Allies | 14 | 4–10 | US gains in Japan, India and Coastal China complemented UK pressure on France. |
| [807](../../shared/048/claude/games/807/observer.md) | 2086bb0 P4-S+M | Axis | 5 | 10–4 | R4 Egypt threatened ten. US and UK Italy denials ended when US ground troops were wiped out in France and Italy. |
| [808](../../shared/048/claude/games/808/observer.md) | 2086bb0 P4-S+M | Axis | 11 | 10–4 | Five earlier threats were denied. Germany reached eleven in France and Italy, so the US taking France was insufficient. |
| [809](../../shared/048/claude/games/809/observer.md) | 30baefe release | Allies | 9 | 4–10 | US bombers cleared Egypt. Russia took Egypt and Interior China on its last turn. |
| [810](../../shared/048/claude/games/810/observer.md) | 30baefe release | Axis | 11 | 10–4 | Japan seized the Caucasus and sank the invasion fleet. Germany retook France after a British denial. |
| [811](../../shared/048/claude/games/811/observer.md) | 30baefe release | void | 7 | 8–6 | Void. A Red Sea transport was stranded J7. Six full rounds only. |
| [850](games/850/observer.md) | main 1a051680 | Axis | 7 | 10–3 | Japan took Moscow, Britain liberated it, then Germany took Moscow and India. |
| [851](games/851/observer.md) | main 1a051680 | Axis | 10 | 10–3 | US Moscow liberations R5 and R9 could not prevent Japan taking Moscow and Egypt together. |
| [852](games/852/observer.md) | main 1a051680 | Axis | 4 | 10–4 | Egypt, India and the Caucasus fell. Japan took Interior China for ten while Russia still held both factories. |
| [853](games/853/observer.md) | main 1a051680 + P1 | Axis | 6 | 10–4 | Two Allied denials R4 and one R5. Germany recovered France R6 with Egypt and India already lost. |
| [854](games/854/observer.md) | main 1a051680 + P4 | Allies | 16 | 6–8 | Britain and America recovered Egypt R12. The US took Italy R16 for an 8–6 lead despite Moscow falling again. |
| [855](games/855/observer.md) | daa35f27 + P4 | Axis | 6 | 10–4 | US France and Italy denied J5. Japan took Moscow and recovered Italy R6. |
| [856](games/856/observer.md) | daa35f27 + P4-S | Axis | 11 | 10–4 | Britain freed Moscow, Germany took France, and the US cleared Italy without a ground survivor. |
| [857](games/857/observer.md) | 6815f448 rc1 + P4-S | Axis | 16 | 10–4 | Britain freed India and Moscow R6. Germany took Egypt and France R15. Japan secured Italy and Interior China R16. |
| [858](games/858/observer.md) | 6815f448 rc1 + P4-S | Allies | 8 | 4–10 | America held France and Italy, then four Russian tanks liberated India through Burma. |
| [859](games/859/observer.md) | 6815f448 rc1 + P4-S | Allies | 14 | 4–10 | Britain held Berlin, the US liberated India and Russia took Interior China. |
| [860](games/860/observer.md) | 101f0a35 integrated P4-S | Axis | 6 | 11–3 | India J4, Egypt J5, Moscow J6. Germany recovered France and Italy to reach eleven. |
| [861](games/861/observer.md) | 101f0a35 integrated P4-S | Axis | 6 | 10–4 | US Italy denied ten R5. Egypt J6, UK France and German recapture of both European points left the US needing two. |
| [862](games/862/observer.md) | 101f0a35 integrated P4-S | Allies | 14 | 4–10 | Russia occupied US-cleared France R6. Britain eliminated Germany R9 and regained Egypt R13 and India R14. |
| [863](games/863/observer.md) | 101f0a35 integrated P4-S | Axis | 6 | 10–4 | German R4 strike at the Azores disrupted US relief. Japan took India and Germany seized Moscow and the Caucasus R6. |
| [864](games/864/observer.md) | 101f0a35 integrated P4-S | Allies | 14 | 4–10 | Berlin fell to the US R5. America freed Moscow R10 and India R13, then took Interior China. |
| [865](games/865/observer.md) | 101f0a35 integrated P4-S | Axis | 3 | 10–4 | G1 Egypt and destruction of American lift delayed relief. G3 Moscow and Caucasus, one German tank survived the Russian counterattack. |
| [866](games/866/observer.md) | 101f0a35 integrated P4-S | Axis | 6 | 10–4 | Japan took Egypt R5 and India R6. US and Russian attacks on the Caucasus failed despite Moscow holding. |
| [867](games/867/observer.md) | 101f0a35 integrated P4-S | in progress | 1 | — | See round review. |

### Arc and power identities

On stock the Axis won five of six. P1 split two apiece across 803–805 and 853. P4 split 854 and 855 on different builds. The extra-Moscow P4-S+M went 2–1 Axis in 806–808. Plain P4-S on 6815f448 went 1–2 in 857–859. Integrated 101f0a35 went 5–2 and release 30baefe went 1–1. Keep these samples separate when interpreting changes.

Japan converted early landings into factory pressure. Germany punished single-front defenses, especially with two points available after Britain moved. Britain enabled immediate liberation in 857 R6, retaking India and Moscow. America needed time to deliver troops, then could trade both France and Italy. Russia could survive and become the last attacker, as in 858 and 859. A surviving Moscow did not guarantee victory in 852, 853 or 856.

In 853–857, the Axis reached ten at the end of a seat's turn in four games. The first threats came on J4, never, J5, J9 and J6. Eight of twelve crossings were reversed in the same round, four each by Britain and America. Only two involved freeing Moscow. Most relief came by taking a different point. See the per-seat traces in summary.json. Claude's 804 A4, 805 R3 and 808 R5 likewise show denials via Italy, Moscow and the Caucasus.

Of 9 completed integrated and release games with full diaries, the Axis reached at least ten by the end of a seat’s turn in 9. There were 15 crossings from below ten and 9 immediate denials before the round check. Allied VP captures on those denial turns included France 5 times, Italy 3, the Caucasus 1 and Moscow 0. One turn may transfer multiple points. The 3-round Axis win in 865 followed an opening attack in the northwest Atlantic that destroyed 43 credits of US forces. German armies took Moscow and the Caucasus before US transports could reach a point. Russia destroyed five of six remaining Moscow tanks and still lost. Game 864 went from no Russian income to an Allied win after the US freed Moscow R10.

### Round paths

Each entry gives round-end Axis–Allies VP followed by income in Japan/Britain/Germany/US/Russia order, beginning with R1. Claude data comes from the respective observer records. Astra data comes from actual end-of-round snapshots. An active game may have one more round in progress.

- **800** 7–7 33/28/31/26/24 · 7–7 39/27/32/26/16 · 7–7 42/31/33/31/4 · 9–5 46/27/42/26/1 · 8–6 46/27/40/31/0 · 10–4 51/22/45/26/0
- **801** 6–7 38/28/32/26/18 · 7–7 44/26/32/26/18 · 8–6 50/21/34/26/14 · 9–5 53/18/30/31/12 · 9–5 57/16/29/30/12 · 11–3 65/16/33/26/1
- **802** 6–7 37/28/36/26/19 · 8–6 41/27/36/26/21 · 7–7 45/26/25/31/24 · 6–8 50/23/17/41/21 · 6–8 51/23/13/41/24 · 6–8 50/19/11/47/25 · 7–7 54/23/11/39/25 · 7–7 58/21/11/37/25 · 7–7 58/42/0/33/18 · 7–7 58/42/0/33/18 · 5–9 58/42/0/32/20 · 4–10 53/44/0/33/25
- **803** 7–7 36/28/33/26/23 · 8–6 44/27/35/26/16 · 7–7 47/25/33/33/12 · 7–7 47/23/34/37/7 · 7–7 43/30/34/34/10 · 8–6 45/24/33/35/17 · 6–8 37/27/24/39/28 · 6–8 47/22/18/39/29 · 6–8 54/22/16/35/28 · 6–8 58/22/15/35/26 · 6–8 59/20/2/46/27 · 5–9 60/22/2/48/21 · 6–8 57/22/2/48/26 · 4–10 46/23/2/47/38
- **804** 7–7 36/28/36/26/19 · 7–7 42/28/32/26/19 · 9–5 48/22/33/26/17 · 9–5 55/16/28/30/18 · 9–5 55/27/6/28/26 · 8–6 57/31/5/30/22 · 5–9 55/41/0/32/26 · 6–8 61/41/0/31/23 · 5–9 59/43/0/30/24 · 5–9 59/43/0/31/23 · 5–9 56/44/0/31/26 · 5–9 52/44/0/33/28 · 4–10 47/51/0/31/28
- **805** 7–7 33/28/32/21/23 · 7–7 40/26/37/28/13 · 9–5 45/21/38/28/11 · 10–4 44/23/38/33/0
- **806** 6–7 34/30/32/26/22 · 7–7 40/30/29/28/25 · 7–7 40/29/30/28/24 · 6–8 51/23/16/37/25 · 8–6 54/21/16/33/28 · 7–7 61/16/12/32/34 · 8–6 58/16/21/32/28 · 8–6 52/16/29/36/22 · 9–5 57/16/29/32/21 · 8–6 22/16/29/41/26 · 9–5 22/16/21/42/33 · 7–7 17/16/25/53/28 · 5–9 15/22/29/53/22 · 4–10 16/21/25/54/25
- **807** 6–7 36/29/32/26/18 · 7–7 45/28/33/28/18 · 8–6 47/26/33/29/18 · 9–5 52/19/27/33/22 · 10–4 52/19/37/29/15
- **808** 6–7 34/29/29/23/21 · 7–7 42/30/34/26/15 · 7–7 44/28/28/31/19 · 9–5 49/21/27/30/23 · 9–5 50/20/27/25/29 · 8–6 51/18/27/29/26 · 9–5 51/17/28/25/30 · 9–5 57/14/29/25/25 · 9–5 61/13/28/30/8 · 8–6 65/13/29/34/2 · 10–4 65/13/35/31/0
- **809** 6–7 36/27/36/26/16 · 7–7 45/26/32/26/22 · 9–5 51/19/34/26/21 · 8–6 52/18/20/30/33 · 8–6 54/16/22/30/31 · 8–6 53/20/23/25/32 · 6–8 52/16/4/37/39 · 6–8 54/15/3/37/42 · 4–10 53/17/1/37/43
- **810** 6–7 34/28/32/26/18 · 7–7 42/28/32/26/18 · 7–7 44/26/32/26/16 · 9–5 49/21/31/27/17 · 8–6 52/19/28/31/15 · 9–5 53/16/26/33/18 · 9–5 52/16/18/31/31 · 8–6 50/21/20/33/25 · 9–5 50/17/20/31/31 · 9–5 47/17/24/31/30 · 10–4 48/17/24/31/28
- **811** 7–7 31/28/31/26/30 · 7–7 36/31/35/28/15 · 7–7 39/31/36/28/12 · 6–8 43/27/31/37/7 · 7–7 46/26/34/37/1 · 8–6 53/21/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10 · 8–6 54/20/21/43/10
- **850** 5–7 31/28/34/21/14 · 6–6 32/27/34/25/10 · 5–7 34/28/31/30/7 · 6–7 36/29/38/25/5 · 6–7 31/32/39/26/5 · 8–5 40/21/33/26/16 · 10–3 41/15/51/26/0
- **851** 5–7 31/30/34/23/14 · 5–7 32/29/35/23/12 · 6–6 36/27/37/24/2 · 7–5 37/30/35/24/0 · 5–8 39/29/28/29/8 · 7–6 42/33/32/23/0 · 6–7 40/33/31/28/0 · 8–5 48/28/32/24/0 · 8–5 50/19/34/24/8 · 10–3 57/17/35/23/0
- **852** 5–7 31/28/36/23/14 · 7–7 35/31/39/23/11 · 9–5 31/32/38/25/14 · 10–4 41/19/35/25/21
- **853** 6–7 29/28/34/23/23 · 8–6 39/27/38/23/13 · 9–5 41/24/37/24/15 · 9–5 47/16/27/28/23 · 8–6 49/16/27/32/19 · 10–4 49/16/36/23/19
- **854** 6–7 34/28/36/21/15 · 7–7 39/27/35/21/18 · 6–8 40/24/28/32/18 · 7–7 41/22/26/28/25 · 8–6 38/26/40/24/12 · 6–8 23/39/38/28/10 · 7–7 23/39/39/23/17 · 6–8 27/34/41/23/16 · 6–8 17/44/38/30/4 · 7–7 20/43/43/26/2 · 5–9 26/38/38/32/0 · 5–9 29/34/40/32/0 · 5–9 28/35/41/31/0 · 6–8 24/39/49/23/0 · 6–8 19/44/49/23/0 · 6–8 24/39/41/31/0
- **855** 6–7 34/28/36/21/15 · 7–7 39/27/35/21/18 · 6–8 41/24/28/32/17 · 8–6 43/22/31/23/22 · 8–6 49/16/30/32/13 · 10–4 50/16/40/23/5
- **856** 5–8 30/32/34/21/18 · 6–8 30/31/32/22/24 · 8–6 36/30/35/22/16 · 7–7 41/28/24/25/22 · 7–7 41/29/22/27/22 · 7–7 40/29/27/26/17 · 6–8 45/26/22/34/12 · 8–6 44/30/35/21/7 · 8–6 49/21/31/25/13 · 8–6 56/18/24/26/13 · 10–4 57/18/33/21/8
- **857** 6–7 34/27/37/21/14 · 8–6 36/29/35/21/15 · 7–7 41/28/32/25/10 · 7–7 44/25/28/25/17 · 7–7 43/27/21/26/23 · 9–5 39/26/33/21/19 · 8–6 46/26/27/26/12 · 5–9 44/30/18/34/12 · 8–6 45/27/18/29/20 · 8–6 45/26/33/21/13 · 7–7 43/30/27/25/13 · 7–7 44/28/31/21/15 · 7–7 47/28/28/25/8 · 6–8 45/32/28/26/2 · 8–6 47/30/31/25/0 · 10–4 51/26/35/21/0
- **858** 6–7 34/28/34/21/18 · 7–7 38/28/23/21/30 · 5–9 39/29/18/30/24 · 5–9 35/34/20/26/25 · 5–9 38/30/16/30/26 · 6–8 35/25/16/29/35 · 5–9 40/25/11/30/34 · 4–10 29/31/11/30/39
- **859** 5–8 29/31/34/23/15 · 6–7 26/33/34/21/16 · 6–8 26/33/29/25/22 · 7–7 36/28/25/21/27 · 5–9 34/29/22/30/22 · 6–8 42/28/24/26/18 · 6–8 41/29/26/25/16 · 7–7 42/28/29/21/18 · 7–7 45/23/24/26/20 · 7–7 47/23/17/25/28 · 6–8 47/23/12/30/28 · 5–9 45/32/0/30/32 · 5–9 40/32/0/32/37 · 4–10 33/38/0/35/37
- **860** 6–7 34/28/34/21/15 · 8–6 39/27/35/22/11 · 7–7 41/26/30/26/12 · 8–6 46/21/29/27/15 · 8–6 52/19/23/35/9 · 11–3 58/19/32/24/1
- **861** 5–8 28/32/34/23/15 · 7–7 34/32/37/21/9 · 7–7 40/27/31/25/12 · 7–7 41/26/26/26/16 · 9–5 46/23/32/25/3 · 10–4 52/21/33/26/0
- **862** 7–7 36/28/34/23/15 · 8–6 40/27/34/21/13 · 7–7 41/26/25/24/21 · 7–7 45/21/24/29/18 · 8–6 49/19/16/29/26 · 9–5 45/20/15/28/30 · 6–8 41/21/15/28/33 · 8–6 45/31/2/37/21 · 7–7 50/35/0/37/16 · 7–7 50/35/0/37/16 · 5–9 36/35/0/37/31 · 6–8 40/35/0/37/27 · 5–9 36/39/0/37/27 · 4–10 36/44/0/37/22
- **863** 6–7 32/28/34/23/15 · 8–6 39/28/37/21/8 · 7–7 42/27/33/25/5 · 8–6 43/26/35/21/7 · 7–7 41/26/35/21/12 · 10–4 46/21/40/21/1
- **864** 7–7 36/28/32/23/18 · 7–7 39/27/35/21/13 · 7–7 41/26/33/26/3 · 7–7 41/26/31/26/10 · 8–6 48/21/11/37/1 · 8–6 51/20/7/45/0 · 8–6 54/23/4/47/0 · 8–6 56/23/2/48/0 · 9–5 59/23/3/43/0 · 7–7 52/30/1/41/12 · 7–7 50/31/0/41/15 · 6–8 42/31/0/41/25 · 5–9 41/37/0/41/20 · 4–10 37/37/0/45/20
- **865** 7–6 32/26/34/23/18 · 8–6 38/26/36/21/15 · 10–4 41/24/41/21/2
- **866** 6–7 33/28/34/23/14 · 7–6 35/28/36/21/10 · 7–7 43/26/34/21/11 · 7–7 43/27/31/25/7 · 9–5 47/24/32/23/7 · 10–4 51/19/31/23/10

## Bots against skilled play

1. **Count all points needed before the round ends.** Before ordinary attack scoring, calculate how many VP transfers reduce the enemy to nine. Search joint captures with remaining allied seats. Reserve the best reachable forces for that number of objectives. On 860 G6 and 861 G6 Germany reached eleven. Even a successful single liberation leaves ten. On 862 A6 the US cleared France and Russia had a legal ground move to finish the capture. Allow such clearances only when another seat can follow up in time.
2. **Check the last turn before passing.** At R16, compare projected VP, then the income tiebreak, even if neither side can reach ten. In [WATCH 16](games/watch-rc1-p4s-16/observer.md) Germany had 16 infantry, five artillery, six tanks and a fighter available for France but made no attack. The 7–7 outcome lost on income 72–81. Replaying 16-G.json with original purchases, eight infantry plus the artillery, tanks and fighter attacking France, then default bots to the end, won 8–6. Twelve and sixteen infantry also worked. These are alternative continuations of one position.
3. **Check consecutive threats to the capital.** Forecast what remains after Japan, then account for British relief and Germany. Compare holding with a real counterattack before releasing troops to lower-priority regions. In [WATCH 1](games/watch-main-1/observer.md) Russia sent twenty units to Siberia against one infantry R14 and lost Moscow G15. In 850 R7 Britain liberated Moscow between two Axis captures. Cache per-territory threats to control the cost.
4. **Plan a landing through the last surviving ground unit.** Score probability of occupation after bombardment and combat, with a second score for holding through the next reply. Successful combat alone left Italy Axis in 856 A11 and France Axis in 857 A16. Before using another ally's ships, check whether that ally needs them for a higher-probability liberation. In 850 B7 six British units occupied three US transports.
5. **Price the facility transfer.** Add expected bank capture and subtract likely next-turn recapture loot before building on an exposed coast. In 856 the US built in France R7 and Germany retook it for 19 credits R8. In 857 the R3 Urals recapture returned 26 credits to Russia. This can outweigh a modest territorial income lead.

**A useful last-turn test.** In [WATCH 23](games/watch-integrated-23/observer.md) the US sank ships while Russia took the Danube, Kazakhstan and Iran. The Allies lost 76–74 on income at seven points each. In a replay the US instead attacked Poland and lost, but Russia could then take it and win 78–72. Over 300 shared conditional RNG states from that one A16 board, default play won zero as Allies, a Russian adjustment alone won ten and the coordinated plan won 296. These are selected two-turn simulations, outside the bot batch totals.

## Setup recommendations

Keep the integrated P4-S infantry counts. No sea edits or Axis unit deletions. The effect was measured for the package. Different opening routes make per-unit effects non-additive.

| Region ID | 0.4.7 → 0.4.8 | What to watch |
|---|---|---|
| muscovy | 11 → 12 | A second bonus did not improve the bot estimate convincingly. C215 vs C214 +2.78 ±6.00 points. |
| ural_belt | 4 → 6 | A stronger recapture base. Japan still took the Urals in 857 R3 and 860 R4. |
| siberian_waste | 2 → 5 | Keep the bonus here. Transferring two of the three to kamchatka increased early Moscow falls from 16 to 116 in 400 games. |
| nile_delta | 2 → 3 | Egypt still fell to Japan R4 in 857. Expect a speed bump, with Britain needing a fleet or an allied reply. |

P1 added two infantry each to muscovy, ural_belt and kamchatka, plus one in siberian_waste. P2 also added two in nile_delta and a tank in raj and removed a tank from rising_isles. P3 omitted P1's Moscow bonus. P4 shifted one P1 Moscow bonus to Egypt. P4-S moved the two Far East bonuses to Siberia. The P4 trim removed the single P4 Siberia bonus. A19 tested just two extra infantry in kamchatka.

On frozen rc1, C213 stock was 327/399. A27 P4 was 244/400. A28 trim was 271/400, +6.75 ±6.60 paired points vs A27. P4-S C214 was 211/399, −8.02 ±6.44 vs A27 and −28.89 ±6.07 vs C213. The extension C218 brought P4-S to 799/1495 with five draws. Moscow fell in 500/1500, 50 by R4.

Adding two neutral infantry in anatolian_plateau cut G1 attacks there from 242 to 116. Axis battles in Egypt by R6 occurred in eight seeds vs three. A25 was +4.26 ±6.34 points vs C214. A26 with a British tank in raj gave −3.78 ±6.71. Through R6 the number of seeds with Allied battle wins in Burma rose from 222 to 298, but in India only from one to two. Axis battle wins there fell from 88 to 71 seeds. Battle records omit uncontested moves. Test India separately with skilled seats in 0.4.9.

## Rules

### Confirmed defect, fixed in candidate

R046-01 boarding could leave a transport unable to land. On 1a051680 copy [854 before the order](games/854/unboarded-j6.json) to a scratch save. As J during R6 combat movement with one credit left, issue `{"type":"move","unitIds":["u182","u174"],"to":"med_e","onto":"u284"}`. Inspect med_e and try to finish attack moves. The second coast uses the move needed to reach a landing. Neither a landing nor a phase end was legal. The CLI has no undo. The client has undo, so this does not establish an unrecoverable client lock.

The original failure is preserved in [blocked-j6.json](games/854/blocked-j6.json). To continue the game I reversed only the three boardings, verified reapplication against the blocked position apart from diary ordering and did not reroll combat or randomness. See scripts/undo854.py and [the fix check](logs/repro-check.txt). The fix on 21d42f7 rejects the combined order and keeps the one-coast route legal. 

A distinct later-order block occurred on integrated 101f0a35. In [862 J11](games/862/blocked-j11.json) try to end attack moves, then check Black Sea moves. Empty transport u284 has no usable move and no troops remain to pick up. In scripts/undo862.py the exact reproduction starts from round-10.json, buys eight tanks, sends two transports and escorts into the Black Sea, lands u489 in Ukraine and sends u490–492 and bomber u189 directly into Ukraine. The engine requires a landing or undo. The CLI could not undo. I reproduced the blocked state exactly, then replayed omitting u284 from the fleet order. Only u284 and the diary changed. No combat or randomness changed. This demonstrates a CLI dead end after later orders consume cargo, separate from the two-coast bug.

Claude’s game 811 on 30baefe4 is void. I verified the [J7 position](logs/repro811.json) on 101f0a35. After u394 landed u390 in East Africa, u418 and its cargo u360 and u392 in red_sea had no moves. Japan had one credit, below the three needed for a neutral landing. End phase failed. This is the loaded-transport counterpart to the 862 case. A move checker must consider other transports that depend on the same coast.

In 864 A8 and B9, two transports moved together and all cargo went on one. The North Sea transport left empty had no legal pickup when phase end was checked. See games/864/blocked-a8.json and blocked-b9.json. I verified the original orders via scripts/undo864.py and undo864b.py and replayed without the unused ship (u308 then u348). The A8 check normalized duplicate news and transient log text. Both recoveries preceded combat and preserved RNG and other orders. Count 864 as an assisted game.

### Awkward but working

A cleared coast with no surviving attacking ground unit stays with its defender. A factory can swing banked credits on repeated recapture. Reaching ten is provisional until the round ends. With Germany out, Britain, America and Russia can all act before Japan replies. Each affected a recorded result.

### Tool and display problems

The bombardment line in combat.ts prints the damage count returned by applyHits as defenders lost. In 858 A5 France two hits destroyed one tank. In 859 A10 Italy one hit only damaged a tank. The diary correctly recorded one and zero bombardment kills. Count destroyed casualties separately. Add undo to the CLI for uncommitted orders. The original 854 R5 snapshot was overwritten during diagnosis. The text review and the separately named blocked snapshot remain.


## Caveats

The five seats in each series use the same model with separate notes. Strategies recur and adapt across seeds. The observations are correlated and include execution errors. Game 854 used the boarding correction described above. Some bot suggestions during 854 may have come from a different AI checkout while tests ran. Games 862 and 864 used verified undos before combat. Game 811 was void and excluded. WATCH uses default bot styles, whereas the harness varies styles by seed. A WATCH observation is evidence about its saved position even when the same harness seed plays out differently.

The holdout estimates a bot win rate for this ruleset. Changes to research, opposition quality and player coordination can change it materially. Early and late subgroups, branch screening and individual counterfactuals are exploratory. Full counts and paired comparisons are in summary.json.
