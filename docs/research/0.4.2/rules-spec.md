## 0.4.2 rules spec (final, @johntylernyc, 2026-12-21)

This replaces earlier drafts on this issue. The rule source is the recap page (https://claude.ai/artifact/PKcKMCwNjnHt6YmkpnSmQf; source in `docs/research/0.4.2/rules-recap.md`).

**Principle:** the in-game text (`packages/engine/src/info.ts`, `packages/rulebook/src/chapters.ts`), `rules/RULES.md` (the detailed help) and the engine are one rule set. Every rule gets an ID. The text and RULES.md are generated from engine values, and CI fails on any drift.

### Already on the research branch
Each of these needs its text brought into line:
- sea passage;
- the map split and the coasts;
- bombardment at 1 shot per ship, capped at the troops landing.

### Engine changes
1. **Victory**
   - Italy (`boot`) becomes a VP territory: 14 VP in total, 10 to win.
   - The VP check runs from **round 1**.
   - After round 16, the **most VP** wins. A VP tie goes to **territory income** (halved for a lost capital, without the US bonus).
2. **Facilities** may be placed on any land with income of 1 or more.
3. **Deploy:** a power can't end deploy while any bought unit still has a legal placement. Units with no legal placement are forfeit, with no refund.
4. **Neutral penalty:** when units enter an occupied neutral in attack moves, the attacker pays 3 credits from the bank at that moment. With fewer than 3 credits, the move is refused. There is no refund if a declared landing never happens. The neighbouring neutrals gain 1 infantry each, **except a neutral already attacked this turn**.
5. **Scorched earth:** only on **Russia's original territories**. A captor collects a flat **half income, rounded up**, for as long as it holds the land.
6. **Mass levy:** 1 free infantry per facility in a territory **Russia owned at the start**, unless that facility is fully bombed out.
7. **Units:** bomber attack 7, fighter attack 6. Costs and defence are unchanged.
8. **Japan:** only **fighters** get +1, and only when **attacking** in sea battles.
9. **Research:** breakthroughs are drawn with **even** odds.
10. **Lend-Lease:** any Axis **warship**, submerged subs included, closes any Lend-Lease sea route; transports never do. The North Atlantic route therefore closes for any Axis warship, not only German subs.
11. **US +2 facility capacity:** only for facilities on land the US owned at the start.
12. **Logistics:** the +1 move counts only for movement within your own land.
13. **Frozen seas:** only Russia may deploy ships into a frozen Arctic zone, because it plays last, at the end of winter.
14. **Liberation**
    - While the original owner has lost its capital (or has nothing left), the liberator holds the land it liberates.
    - When the capital is retaken, **all** of the owner's original territories go back to it at once.
    - Land the owner gained during the game stays with whoever holds it.
    - **No units rise** on any liberation.
    - Loot stays with the liberator, and never comes from an ally.
15. **No support moves after battle:** units that took part in a battle can't move in support moves, including by imperial shipping. Aircraft still fly to land.
16. **Aircraft landing**
    - Attackers must land where they were eligible to land in attack moves, and a carrier needed to catch them must move there.
    - Safe landings are your own or an allied carrier, your own or allied land, or land an ally captured on an earlier turn. Land captured this turn never counts.
    - Defending aircraft whose carrier sinks get a 1-space move in the attacker's support moves. The engine picks the landing: your own carrier or land before an ally's, then the most defence, then the closest. If none is reachable, they crash.
    - Attacking aircraft never get that move.
    - Kamikaze is the exception: aircraft may attack with no landing in range, and may crash.
    - Defending aircraft on land never move.
17. **Attackers:** fighters and carriers move separately. Every unit ordered into a battle zone fights. Fighters that are held back don't fight; they may land on that carrier in support moves if it survives, or else they need another landing in range.
18. **Retreats:** a retreat that would put aircraft on land captured this turn is refused. Ground units may retreat to friendly land captured this turn.
19. **Sub-dive landings:** if a sea battle ends because the enemy subs dive, the declared landings go ahead, provided no enemy warships remain in the zone.
20. **Unchanged:**
    - two-hit units repair at the start of their owner's turn;
    - elimination happens when the other team owns no facility at all;
    - Sonar gives all of a destroyer's dice +1 while an enemy sub is in the battle.

### Text only
- **Sonar:** all destroyer dice get +1 while a sub is present.
- **Elimination:** the other team owns no facility at all.
- **Transport cargo:** drop the fixed AA gun.
- **Arctic ice:** document crushing, the one-step exit and the aircraft bonus.
- **Lend-Lease:** document the route conditions.
- **Defender losses:** cheapest first, until #271.
- **RULES.md:** rewrite it from scratch to match.

### Later (not 0.4.2)
- Defence strategy, #271.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
