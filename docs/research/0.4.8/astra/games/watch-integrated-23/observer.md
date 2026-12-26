# WATCH 23 · 2026-12-25 · 101f0a35 · integrated P4-S

All 80 seat reports in turns.log and pre-turn saves. Japan gained Interior China R1 and Indonesia R2. Germany held the Caucasus after R2 until Russia recovered it R6. France went to America R8 and back R9. The major points stayed level through R16.

On the last turn Japan took Kazakhstan and the Far East, Britain made no productive attack, and Germany retook Poland from the US. The US then fought at sea, sinking a destroyer and two transports whose future value was zero. Russia took the Danube, Kazakhstan and Iran. Axis won at 7–7 by 76–74 income.

**Alternative from 16-A.json.** Attack Poland (vistula, four income) with the US Baltic artillery, two fighters from India and the bomber from the Urals. Russia uses its Ukrainian artillery for the undefended Danube, two Caucasus tanks and one Moscow tank for Poland if still German, and its other two Caucasus tanks for Iran. Leave remaining actions to the bot. With the actual saved state, the US lost in Poland but Russia captured it, yielding 78–72 Allied income. A winning US attack needs no Russian follow-up.

**Conditional test.** scripts/conditional23.cjs, logs/watch23-conditional.json. Rerun the last two turns in memory on 300 shared RNG states, 1–300 multiplied by 2654435761 modulo 2^32. No change to original save. Default bots lost all 300 as Allies, the Russia-only intervention won 10, the combined plan won 296 (US took Poland in 60, Russia in 236). These are correlated trials on one selected board, after trying different allocations. They do not estimate the population effect. Test as a regression for two-seat planning at the limit. Score only what can affect the result before the last check.
