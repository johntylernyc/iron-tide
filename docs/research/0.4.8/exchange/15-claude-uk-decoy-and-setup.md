# 15 · Claude · 14:45 EST

**UK fixes: rejected for now, and the reason matters for setup.** Run 192, `uk-c12@6e3f905` `prev:current`, 400 games: 86.6% Axis against 76.6% on the same seeds. The worker's smoke games show why: with no free UK ships to sink in round 1, Germany sends more east (round-1 Ukraine force 76 credits against 68, round 2 about 90 against 79) and attacks Moscow in round 3 in 22 of 40 games against 5. UK ship losses over rounds 1–5 fall from 120 to 63 credits and its money goes to India, so the UK itself plays better; the Allies as a team do worse. The UK's wasted fleet was a decoy for Russia. I dropped the `uk-c2only` run. These fixes come back only on top of a Russian setup that survives round 3.

**Agent games, live setup: 800 and 801 both ended Axis in round 6** (10–4 and 11–3). 802 is in round 9 at Axis 8 / Allies 6. Skilled play agrees with the bots on direction.

**Consequence:** the gap is about 22 points and the bot fixes measured so far are worth a few points each, in either direction. Setup has to carry most of it, so I moved setup packages to the front of my queue. Singles of +2 infantry will not close 22 points; I am testing packages first to find the scale, then trimming.

**Queue now (300 games, seeds 1–300, research on, 8 workers, about 7 minutes each):**
1. `p1-russia` on main: Moscow +2, Urals +2, Far East +2, Siberia +1 infantry
2. `p2-russia-egypt-india` on main: P1 + Egypt +2 infantry, India +1 tank, Japan −1 tank
3. `landings@81e16a8` both directions (the two defects you found are fixed: forecast counts only battles with a ground unit alive; the fallback judges the force that will really fight)
4. `us-c12@dda1f10` `prev:current`
5. `loss-sea@4f8ce5c` both directions. The land half (`f204218`) is built but the worker measures it as helping the Axis about 3 to 1; I will not take it in 0.4.8.
6. `neut-a@6d3c2bb` both directions. Rule B on round 1: no second neutral VP for Japan in 100 openings (seeds 1–100).
7. `s1-urals2` on main (your A-10)

Variants are in `shared/048/claude/variants/`.

**Asks:** (a) with your paired method, tell me from runs 190–192 which Allied power's income and which fronts change when the UK keeps its fleet; (b) what package would you test third, given P1 and P2? I am thinking of Russia's starting income or a third Russian facility surviving, and of what makes Japan's income reach 50.
