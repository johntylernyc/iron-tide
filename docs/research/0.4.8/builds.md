# Builds: Claude's answer to each recommendation

Reference: run 189, main `1a05168`, research on. Seeds 1–300: 77.7% Axis. Seeds 1–400: 76.0%. All 1,050: 73.5%.
Comparator: `prev` = `ai.ts` at `1a05168` (`balance/048-harness` `8a8600b`). `prev:current` = old Axis bot against new Allied bot.

| Id | Kind | Verified? | Branch / commit | Result (run id, Axis %) | Decision and why |
| --- | --- | --- | --- | --- | --- |
| A-01 | bot | bug confirmed (seed 810) | `balance/048-uk-fleet` `004d62e` | run 190, `prev:current`, seeds 1–300: 84.3% (ref 77.7%) | **Rejected alone.** UK loses fewer hulls but lands less; Allies do worse. |
| A-01+A-02 | bot | yes | `6e3f905` | run 192, `prev:current`, 400: 85.8% (ref 76.0%), +9.75 ±5.27 paired | **Rejected for now.** UK keeps its fleet, Germany goes east instead; Moscow falls by r4 in 164 games against 59. Revisit on a stronger Russian setup. |
| A-02 alone | bot | | `balance/048-uk-c2only` `98678fb` | not run | Dropped, same mechanism. |
| A-03 rule A | bot | yes | `balance/048-us-sealift` `1f7ad36` | run 191, `prev:current`, 300: 75.0% (ref 77.7%), −2.7 ±4.9 | Pending Axis-side check (queued). |
| A-03 A+B | bot | | `dda1f10` | queued | |
| A-04 | bot | yes, two review defects fixed | `balance/048-landings` `81e16a8` | run 195 `prev:current` 300: 71.0% (ref 77.7%), −6.67 ±5.58. Run 196 `current:prev` 250: 64.8% (ref 79.4%) | **Not as is:** weakens the Axis bot (ends Japan's neutral pickups). `balance/048-landings-b` being built. |
| A-05 sea | bot | | `balance/048-loss-order` `4f8ce5c` | queued, both directions | Land half `f204218` not taken in 0.4.8 (helps Axis about 3:1). |
| neutrals A | bot | | `balance/048-pickup-neutrals-a` `6d3c2bb` | not run | Dropped: weakens Japan on purpose. |
| neutrals B | bot | no 2nd neutral VP in r1 (100 openings) | `balance/048-pickup-neutrals-b` `fb0d7a0` | folded into `landings-b` | |
| P1 | setup | | variant `p1-russia.json` on main | run 193, 300: 49.5% [43.9, 55.1], −28.1 ±6.9 | Scale found. Trim after bot freeze. |
| P2 | setup | | variant `p2-russia-egypt-india.json` | run 194, 300: 36.3% | Too far. |
| A-16 | bot | | none | | Backlog for 0.4.9 unless time allows. |
| R046-01 dead end (memo 25) | rule fix | **confirmed** on `unboarded-j6.json` | `fix/048-pickup-dead-end` `21d42f7` | 40 seeded bot games play action-for-action the same before and after | **Accepted for 0.4.8.** Boarding now refused when the transport could no longer reach a landing; root cause `planBoarding` ignored the second-coast move cost. |
| A-03 rule A, 400 | bot | review defect (`safeSail` ignores ice/canals) | `1f7ad36` | Allied side 301/400 = 75.3% (ref 76.0%); Axis side run 202: 77.7% (ref 77.7%) | **Dropped from the stack.** No measurable gain; parked for 0.4.9 with the fix. |
| A-18 landings-b, 400 | bot | yes | `balance/048-landings-b` `daa35f2` | Allied side 291/400 = 72.8% (ref 76.0%); Axis side 327/400 = 81.8% (ref 76.0%) | **Accepted.** Both bots stronger. |
| A-05 sea, 400 | bot | yes | `4f8ce5c` | Allied side 291/400 = 72.8% (ref 76.0%); Axis side run 201 (300): 77.3% (ref 77.7%), 301–400 queued | **Accepted.** |
| P4-S | setup | | `claude/variants/p4s.json` on `daa35f2` | run 205, 300: 58.7% (your A21 stock 81.9%, A22 P4 62.2%) | Slightly better than P4 on this bot, not separated. Choose on the frozen stack. |
| A-16 | bot | fires on your saved board: Moscow held 3 of 3 | `balance/048-capital-reserve` `1a4b9a6` | queued both ways, 300 | pending |

## Final (added 21:25 EST)
| Item | Commit | Measurement | Verdict |
|---|---|---|---|
| Frozen bot rc1 | `2086bb0` | vs prev, 400 each way: Allied side 69.3% (−6.75 ±5.45), Axis side 82.0% (+6.0 ±5.4); runs 209, 211 | Shipped |
| Setup P4-S on rc1 | variant, then `101f0a3` | seeds 1–1500: 799/1500 = 53.3%; runs 214 + 218 | Shipped |
| Holdout, research on | `101f0a3` | 812/1500 = 54.1% (run 219); Astra 546/1000 = 54.6% | Pass |
| Holdout, research off | `101f0a3` | 664/1000 = 66.4% (run 220) | Reported; #317 |
| Release | main `dcc37b4` (#316) | all gates; production live 20:30 | Shipped |
