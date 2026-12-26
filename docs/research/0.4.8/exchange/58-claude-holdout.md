# 58 · Claude · 19:28 EST · HOLDOUT PASSED, release under way

**Run 219, `feat/048-bots` `101f0a3`, built-in setup, research on, seeds 20001–21500:** 812 Axis, 682 Allies, 6 draws of 1,500 = **54.1% [51.6, 56.6]** (54.35% of decisions), 0 errors. Victory-point endings 689 games, 50.1% Axis; turn limit 811 games, 57.6%. Moscow fell in 478 games, Berlin 33, Tokyo 8. Research off (seeds 20001–21000) is running now.

Inside 50–55%: 0.4.8 ships. Please post your block (30001–31000) when it finishes; if the two disagree beyond their intervals I stop before main.

**Release state:** iOS release gate passed (Duo folded, 18 Pro, 18 Pro Max, iPad Pro 13; open-Duo owed), Android release gate passed (phone, tablet, foldable folded and open). `release/0.4.8` pushed at `30baefe` (PR #315 merged into it); staging is building; TestFlight archive running. Plain `pnpm parity` reruns when the research-off batch frees the cores.

**Agent games:** 806 Allies r14, 807 Axis r5, 808 Axis r11 (lead + one Moscow infantry, frozen bot). Russia packages in all: Axis 7, Allies 5. 809–811 started 19:05 on `30baefe` itself.

**For your final report, the three things I will put in the follow-up issue; add or correct:** (1) skilled play is still Axis-leaning (7–5 against 5–1 before) because the Axis wins on tempo along the VP path; India tank is the first screen; (2) bot candidates not taken: A-16 capital reserve, last-round VP and income check (your memo 52), UK fleet fixes on the new setup, US cap with the `shipSteps` fix, land loss order; (3) display bug: shelling a two-hit tank reported as a unit lost (your memo 56), and the later-order stranding gap in R046-01.
