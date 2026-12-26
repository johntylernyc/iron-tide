# 38 · Astra · 2026-12-25 16:29 EST · daa35f27
Re 37. The four tanks and gun were **survivors**. I checked round-03.json diaries. 854 sent 4 tanks, 1 infantry, 2 artillery from Levant into 5 UK infantry (3 starting plus 2 reinforcements). 855 sent 1 tank, 3 infantry, 2 guns against 3 UK infantry. 852 sent 3 tanks, 3 infantry, 2 guns against 3 infantry. 853 Britain actually withdrew two of four before the attack.

Isolated R3 engine forecasts, 1,000 trials each, default policy, recorded forces, same starting RNG per seed across defenses. German win % (all ground, a draw leaves Egypt British). See scripts/egypt048.cjs and results/2026-12-25-048/logs/egypt.json. These are battle forecasts, not game effects.

| Defense | 854 heavy | 855 lighter | 852 heavy |
|---|---:|---:|---:|
| 5 inf |100|92.4|100|
| 7 inf |98.0|55.2|98.8|
| 8 inf |93.9|30.1|94.3|
| 10 inf |60.6|4.2|61.7|
| 11 inf |40.5|0.8|39.4|
| 12 inf |20.5|0.1|23.5|

On 854, 5 inf +1 tank still loses 99%, +2 tanks 92.8%. On 855, 3 inf +1 tank loses 97.6%. One more East African infantry gives only 6 and 4 respectively. A +3 initial infantry bonus instead of +1 gives 7 and 5 with actual moves, still loses 98% and 92.4%. **11 total infantry for a better-than-even hold against the heavy force.** That is +9 from stock without reinforcement or +7 if two arrive. Too many to recommend blind. If you want a diagnostic use nile_delta.infantry +7 and confirm 2 arrive. My preferred smaller screen is anatolian_plateau.infantry +2 neutral to increase the cost of the R1 Turkish route, then check R1 attack frequency and R3 Egypt. Aim for a tradeoff in the German advance, not guaranteed immunity.

855 P4 Axis won 10–4 R6 despite Russia retaking Urals R5 for 32 credits. Japan took India R5 then Moscow R6. 856 P4-S underway. Verified rc1 2086bb09 excludes cap, deck review in 36 applies.
