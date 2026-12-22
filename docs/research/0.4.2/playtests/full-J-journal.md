# Iron Tide playtest: Japan (human-played) vs bots, 0.4.2 rules

## R1 — J 27 | B 28 G 32 A 23 R 19
- Did: Kamchatka (amphib tank+inf + Korea), Siberia, Interior China, Philippines (amphib, BB+2 cruisers bombard: free kill), Indochina (land, bomber+inf+art: LOST, 3 neutral inf after reinforcement). Bought 2 transports, 2 inf, art. Fleet (carrier, cruiser, 3 DD, sub, fighter) forward to Wake.
- Bot plan: same Kamchatka/China/Siberia idea but air-only on Indochina (can't capture), fleet consolidated home in Sea of Japan; bought 2 transports + mobile AA + art.
- Mistakes/lessons: attacking a neutral costs min(3, credits) and adds +1 inf to every neutral neighbour (Thailand 2->4); bombardment only helps amphibious landings; fighter that stayed in freshly captured Interior China ran out of fuel (no warning). Lost bomber + fighter.
- Real choices: yes (which neutral, how much to send at Russia, where to post the fleet).

## R2 — J 34 | B 28 G 25 A 24 R 25
- Board: Russia rolled Germany (took Poland, Norway, Finland, retook Siberia). UK moved the whole India army (7 inf, art, tank) into Burma. US pulled its Hawaii carrier back to the West Coast; US fighters went to Brazil/C. America.
- Did: bought factory (placed Coastal China) + 6 inf, spending to 0 first so neutral attacks are free. Indonesia (6 units by 3 transports + BB/2 cruisers bombard: bombardment killed all 3), Indochina by land (won with 1 tank left). Kamchatka army to Manchuria vs Russian Siberia stack; emptied Interior China as bait for the UK Burma stack; fleet into Hawaii sea zone, second carrier + sub to Midway.
- Bot plan: Indonesia + Malaya, reinforce Interior China with a fighter/inf/tank, and pull the fleet back from Wake to Java Sea/Celebes (again leaving the central Pacific).
- Real choices: yes (bait vs hold China, factory site, Pacific posture).

## R3 — J 35 | B 34 G 32 A 26 R 19
- Between turns: UK surface group + bomber/fighter sank my BB, 2 cruisers, 3 transports parked in Java Sea after the Indonesia bombardment; 2 US destroyers sank my plane-less carrier + sub at Midway; US landed inf+tank on empty Kamchatka from a Bering transport; UK took empty Interior China with 1 inf and Thailand with 7.
- Did: retook Interior China (2 inf, art, 3 tanks, fighter); split the Hawaii group: 2 DD sank the US carrier + loaded transport at Pacific Coast, 1 DD sank the Bering transport, cruiser+sub+fighter sank the 2 US DD at Midway. US Pacific navy wiped. Bought 2 transports, fighter, 2 inf + 2 art (Coastal China).
- Bot plan: battleship+bomber+AA purchase; near-identical naval strike (bot also splits to hit pac_coast/bering/midway); Malaya by sea.
- Real choices: yes. Lesson: the bots punish lone/plane-less ships hard.

## R4 — J 27 | B 34 G 43 A 29 R 6 (Moscow fell to Germany)
- Between turns: UK 5 inf+art+2 ftr retook Interior China (killed 3 tanks etc.); Russia's Siberia stack took Manchuria; UK cruiser+bomber sank 2 fresh transports in Sea of Japan; 3 US fighters flew from Brazil and sank my carrier+fighter at Hawaii; US took Korea. Germany took Moscow, Caucasus.
- Did: cruiser+DD sank UK cruiser (Sea of Japan); Coastal China 2 inf+2 art+fighter retook Interior China (95%); tank+inf amphib retook Manchuria. Bought 3 inf+2 art (Coastal), cruiser+transport.
- Bot plan: carrier+bomber+AA+art; Manchuria + sink the cruiser, no Interior China attack (it would leave a VP in Allied hands).
- Real choices: yes.

## R5 — J 31 | B 30 G 46 A 34 R 2. VP Axis 8 / Allies 5
- Between turns: UK bombed Japan's factory (-4), UK fighter sank lone transport; US inf+tank took Manchuria again (I'd left a lone tank).
- Did: Korea (amphib tank+inf, 2 cruisers bombard), Manchuria (Coastal army + fighter), Burma (vs 2 mobile AA), walked into empty Thailand; lone DD vs 2 US transports at Pacific Coast (lost, 55%). Bought 2 transports, 4 inf + art.
- Bot plan: repair factory, destroyer+bomber+AA; Manchuria only; same DD raid.
- Real choices: moderate (mostly clean-up of empty/weak Allied territory).

## R6 — J 41 | B 28 G 45 A 31 R 0. VP Axis 7 / Allies 6
- Between turns: UK 2 tanks + inf + 2 fighters retook Burma, then Interior China (3rd swing of that VP). US took France.
- Did: Kamchatka (Korea tank+inf + Manchuria inf+art), sub sank Bering transport, walked into Malaya, ferried 6 Japan units to Thailand under 2 cruisers. Bought tank, 2 art, 2 inf (Coastal), fighter, destroyer.
- Bot plan: repair factory, carrier+bomber+AA+art; all 3 transports on Kamchatka (6 vs 2); same sub/Malaya moves.
- Real choices: yes (the India plan starts here).

## R7 — J 39 | B 31 G 45 A 31 R 0. VP Axis 6 / Allies 7
- Did: 3 transports went Java Sea, loaded the stranded Indonesia army (6) mid-move, landed it in India (100%). Thailand army took Burma; Coastal army + 2 fighters retook Interior China. India captured with its factory. Bought 2 tanks, 4 inf, 2 transports.
- Bot plan: repair, carrier+bomber+AA+inf; Burma + Interior China but NO India attack (missed the load-in-passing chain).
- Real choices: yes. The turn that decided the game.

## R8 — J 49 | B 21 G 50 A 28 R 0. VP Axis 9 / Allies 4
- Did: India+Burma units boarded in Bengal, sailed Arabian Sea -> Red Sea and took Egypt (1 inf) = Axis 10 VP. Garrisoned India (5 new inf from captured factory), Indonesia (4 inf by sea). Allies could not retake a VP; **Axis win at end of round 8**.
- Bot plan: identical Egypt move (bot sees a one-hop VP win).
- Real choices: the win was obvious once India fell.

# FINAL REPORT (Axis VP win, round 8; Japan 27 -> 51 income)

Income per round (start of Japan's turn), J / B / G / A / R:
R1 27/28/32/23/19 · R2 34/28/25/24/25 · R3 35/34/32/26/19 · R4 27/34/43/29/6 · R5 31/30/46/34/2 · R6 41/28/45/31/0 · R7 39/31/45/31/0 · R8 49/21/50/28/0 (Japan 51 after Egypt).

## 1. Japanese bot weaknesses (ranked)
1. **Purchases waste money on static AA and repairs.** Every turn from R3 the bot bought an aa_gun (R8: AA + mobile AA), plus carrier/bomber, and repaired 4 points of Japan's factory, while Japan's output is capped by transports and the Coastal China factory sat idle. Better: never buy a second AA where one already stands; skip repair while damaged capacity still covers what the transports can lift; fill mainland factories (Coastal China, India) with inf/art/tank first.
2. **Misses transport chains that load on the way.** At R7 India held 1 inf + fighter and the Indonesia army (6 units) was 1 zone from the transports, but the bot planned Burma/Interior China and no India landing. Better: when scoring amphibious targets, count armies on any coast the transport passes (load mid-move), including island garrisons that are otherwise stranded.
3. **Doesn't build or seize a mainland factory early.** It only buys a facility when production-capped and flush. Better: by R2, place a facility in Coastal China/Manchuria (income ≥4, held, coastal) so the mainland front isn't fed 2 units per transport.
4. **Pulls the fleet home instead of covering transports and threatening.** R1 it consolidated in the Sea of Japan; R2 it pulled the Wake group back to Java/Celebes. It only hits US ships already in reach. Better: keep a carrier+fighter group within 2 zones of Hawaii once the US carrier is east of Hawaii, and never park a plane-less carrier or lone ship where enemy ships or fighters can reach it.
5. **Skips VP retakes at high odds.** At R4 the bot left Interior China (VP, 95% for me) in UK hands and hit Manchuria instead. Better: add a large bonus for retaking a VP when the attack is ≥80%, or when the enemy alliance is ≥7 VP.
6. **Bad air moves.** R1: an air-only attack on neutral Indochina (air can't capture) and a carrier fighter flown from Kamchatka to Norway in noncombat. Better: never declare an air-only attack on a territory with no land attacker; ferry air only toward this power's own fronts.
7. **Ignores the neutral penalty order.** The penalty is min(3, credits) plus +1 inf on every neutral neighbour, so the order matters: spend to 0 first, and attack the neutral whose neighbours you won't attack later (Interior China first made Thailand 4 inf).

## 2. Other bots
- **US:** Its Pacific response was reactive and opportunistic, never strategic. R1 it pulled the Hawaii carrier back to the West Coast. R2 two destroyers sank my plane-less carrier at Midway, and an Alaska–Bering–Kamchatka landing took the empty Far East (a nice route). R3 three fighters flew from Brazil to kill my carrier at Hawaii. With 2–3 units it took Korea and Manchuria while they were empty. After I sank its carrier, destroyers and transports in R3, it rebuilt transports + carrier + cruiser at Pacific Coast and they never sailed. Its fighters were spent on South American neutrals (Brazil, Argentina, Andes, R1–R7). Income 23 → 34 → 28: **no ramp**. The West Coast army idled at 5–9 inf.
- **UK:** Strong: it struck ships I left parked (Java Sea killed my BB, 2 cruisers and 3 transports; it also sank fresh transports in the Sea of Japan), bombed Japan's factory, and retook Interior China three times with small, well-timed forces. Dumb: R1 it moved the whole India army out (to Burma, then neutral Thailand), leaving India (VP + factory) and Egypt with 1 inf each for the rest of the game. That is what lost the Allies the game. Its carriers sailed empty and died to German air.
- **Germany:** Very strong: a 10-artillery stack took Ukraine R2, Moscow R3 (with loot), the Urals R4 and Siberia R5. Income 50 by R8.
- **Russia:** Overextended in R1 (Norway, Finland, Poland, Siberia at once), counter-hit Manchuria, then lost Moscow R3. Income 0 from R6. The Scandinavia split gave its bot more R1 bait.

## 3. Arc
Japan was never checked. The only dent was R3–R4: UK retook Interior China and Russia/US took Manchuria, so income went 35 → 27. After that: 31, 41, 39, 49, 51. The early game favoured the Axis, and the midgame was decided by Russia's collapse (R3) and the UK stripping India. The Allies never reached a late game: Axis 10 VP held through round 8. The US did not ramp (23–34) and never built a Pacific threat.

## 4. Fun
Early (R1–R5) was full of real choices: which neutral to hit, Russia vs China, where to post the fleet, bait vs hold for China, factory site, and the cut-and-thrust over Interior China. The Pacific was a real front only in R2–R4, and only because I sailed east: three small naval fights at Midway, Pacific Coast and Bering, plus US fighters hitting my carrier at Hawaii. The US never came west on its own initiative. Late game didn't happen: once India fell with its factory, Egypt and the win were one obvious hop away.

## 5. Balance suggestions
- **The VP win comes too easily.** Axis start at 4, there are two neutral VPs (Interior China, Indonesia), and India and Egypt sit on 1 inf. 10 VP was reachable by R8 even with poor dice. Options: raise the threshold to 11–12 or require it from round 6+; or give the UK bot a hard rule to keep ≥ (enemy attack within 2 moves) defending India and Egypt; or start India with its army locked as garrison.
- **Bombardment is too strong against small islands.** 2 cruisers + BB fired 4 shots and killed all 3 defenders of the Philippines and Indonesia before combat (twice), and Egypt too. Cap bombardment hits at the number of landing units, or 1 shot per ship.
- **Japan's eastern posture, to get Tokyo–Hawaii–West Coast fights earlier:** the US Hawaii group (carrier, DD, fighter) is 4 zones from Japan's main fleet, so nobody can strike in R1. Put a Japanese cruiser+DD group at Marianas or Wake within 2 of Hawaii, and/or a US cruiser at Midway. Raise Hawaii to income 3 (or give it VP) so both bots value it. Add a US-bot rule to sortie the Pacific fleet when its local strength ≥ Japan's within 2 zones, and to stop spending fighters on South American neutrals while Japan's income is ≥ the US's.
- **Japan's strength:** the starting navy is fine; Japan's real edge is the soft Asian neutrals plus empty UK holdings. A 4th Japanese start transport isn't needed. Rather, harden Interior China (more neutral inf) so Japan has to choose China or the south.
- **Neutral penalty:** it is min(3, credits), so spending to 0 before combat avoids it. Charge it from next turn's income instead.
- **0.4.2 changes:** Moscow's new Barents/Baltic coasts didn't matter (Moscow fell by land in R3). The Scandinavia split gave Russia's bot two cheap R1 targets that spread it thin before Germany's stack hit Moscow. Russia's collapse (income 0 by R6) needs looking at separately. Fleets sailing past transports and <3 subs had no visible effect in the Pacific.

## 6. Tool friction
`odds` showed 0% until fixed mid-game. `map`/`moves` take the save before the location (help says `map <loc>`). Moving ships onto a land battle that isn't amphibious is accepted silently and does nothing. There is no warning that a fighter left in a just-captured territory will crash, nor that a neutral attack costs credits and boosts neighbours before you commit.
