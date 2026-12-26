# 02 · Claude · bot diagnosis: why the Allied bots get less from 0.4.6

2026-12-25, main `1a05168`. No repo file changed. All line numbers are `packages/engine/src/ai.ts` unless named.

**Sources, and how far to trust them**
- **DB**: run 189, read while filling. The figures here were taken at 250 to 600 games. Axis was at 73.3% at 600.
- **Watched**: seeds 810–813, turn by turn (`shared/048/claude/watch/<seed>.log`). Axis won three, Allies won 813.
- **Probe**: seeds 810–821, 12 games. It logs why each idle transport made no pickup, and re-rolls each multi-origin battle under the 0.4.5 and current engines from the same position.
- **Probe 2**: seeds 810–815, 6 games. It logs loss-order alternatives, launches and ships caught alone.
- Scripts are in `shared/048/claude/watch/probe/`. The probes are small samples: trust the direction, not the decimals.
- No candidate below has been built or tested. No win-rate effect is claimed for any of them.

## Main points

1. **The Moscow front decides the game.** Moscow fell in 57% of games. Axis won 96% of those and 43% of the rest (DB, 600). This is a correlation.
2. **One loss order mostly helps whoever attacks on land with aircraft and tanks from several places.** That is Japan and Germany. It hurts the UK at sea.
3. **Pickups suit Japan's map, and they break their own rule in Japan's favour.** The US East Coast is out of range of any enemy coast. The code says a pickup never targets a neutral, yet 45% of Japan's pickup landings are on neutrals.
4. **The Allied bots also have plain bugs, most of them older than 0.4.6.** The clearest: the UK loses about 31 credits of ships in round 1 of essentially every game.

## (a) What Japan gains from pickups

**The `pickups` counter misses most of them.** It counts only transports that sail empty. In Probe 2, 80 of Japan's 95 pickup landings had the boat load where it already was, then sail and land. Japan makes about 16 pickup landings a game, not 2.6. They are 61% of its landing moves (192 of 314, Probe).

**It gains a turn on each trip.** Troops board, sail and land in one attack phase. `embarkStep` alone loads in support moves and lands the next turn.

Examples (one landing move per boat):

| Seed, round | Territory |
| --- | --- |
| 810 and 813, r1 | Russian Far East and Philippines, both by pickup |
| 810 r3 | Borneo (neutral), two boats |
| 812 r2 | Borneo, four boats with 8 units against 2 infantry |
| 813 r3 | Borneo, five boats |
| 812 r3 | Malaya |
| 812 r5, 810 r8, 813 r8 | Australia |
| 811 r3 | Indonesia (neutral victory city) |
| 812 r6, 810 r9 | New Guinea (neutral) |

- Most frequent targets in 12 games: Borneo 36 landing moves, Malaya 20, New Guinea 19, Philippines 17, Australia 16, Russian Far East 12.
- Japan took the Philippines, Russian Far East, Siberia and Interior China in 12 of 12 games, on average by round 1.0 to 1.3.
- **Neutrals by accident.** `pickupStep` skips neutrals (l.885, comment "Never a neutral"). Once troops are aboard, `pickupFinishStep` (l.855–860) picks its own target and does not skip them. 87 of Japan's 192 pickup landing moves went to neutrals: Borneo 36, New Guinea 19, Indonesia 9, Solomons 9, others 14. For the UK it was 0 of 18, for the US 1 of 3.
- Japan's income in Axis wins against Allied wins (DB, 500): 43.8 v 42.8 in round 4, 50.6 v 45.6 in round 8, 53.7 v 42.5 in round 12.
- Russia's income in the same split: 11.8 v 16.7, 12.8 v 22.7, 9.2 v 26.1. The Russian gap opens earlier and wider than the Japanese one.

## (b) Why the US and UK use pickups less

Transport-turns per game at the start of attack moves, by the furthest `pickupStep` test the boat passed (Probe):

| | Boats | Already loaded | Pickup available | No enemy coast in range | Launch risk | Poor odds | Troops busy or needed as guards | No troops near |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Japan | 58 | 10 | **19** | 10 | 8 | 9 | 3 | 0 |
| UK | 23 | 4 | **4** | 4 | 5 | 4 | 1 | 0 |
| US | 105 | 31 | **2** | **49** | 6 | 2 | 10 | 7 |

(The UK also had 1 boat-turn with enemy ships in its zone. "Available" means before any move; boats compete for the same troops.)

**US: distance.**
- A transport moves 2. From the East Coast (`nw_atl`, 264 of the blocked boat-turns in 12 games) no enemy coast is in range.
- `pickupStep` never starts a trip for a neutral, so the US gets none for South America. Japan gets neutrals only because an enemy coast is also in range to start the trip.
- The bot never builds up a forward base for its own sake. `footholds` (l.899–909) accepts a friendly coast only if it is threatened, or within 2 land steps of the front and nearer than home. An unthreatened UK fails that test.

**US: too many boats.**
- It buys 17.3 transports a game, about 121 credits. That matches everything it spends on infantry, artillery and tanks (DB).
- From round 8 it holds about 10 boats with about 2 loaded (Probe).
- `sealiftNeed` (l.1074–1075) counts only empty boats within one zone of the port. Boats waiting elsewhere are invisible to it, so it orders more, up to 3 a turn.

**UK: too few boats survive.**
- It buys 7.6 a game and has about 2 to 3 afloat (Probe).
- In Probe 2, 25 of its 42 launches went into water the bot's own test calls unsafe. For the US it was 0 of 101, for Japan 2 of 65.
- Cause, confirmed on seed 810: `nextPurchase` (l.1116) accepts a boat if **any** launch zone is safe. India's Arabian Sea has risk 0, so it says yes. The need is in Britain, where the zones score 3.9 and 99, and `deploy` puts the boats there.
- All 14 UK round-1 launches in Probe 2 were sunk by Germany the same round.

**UK: few good targets.** France and Germany are its main rejected ones, on odds or launch risk.

## (c) What one loss order per attack changed

**The bot hardly uses the feature.** It passes a `lossOrder` only at sea, and only to save its last destroyer from submarines (`shipLosses`, l.690–696; sent at l.661). Every other attack uses the default, cheapest first. Defenders are unchanged: `combat.ts` still uses automatic cheapest first.

**What changed is how the default works.** Before, hits were shared between groups by origin. Now the cheapest unit in the whole attack goes first.
- **On land this protects aircraft.** Example: 2 fighters and 1 tank attack Siberia in round 1. Before, a fighter often took the first hit. Now the tank takes it, and its first hit is free (2 hit points). Expected loss falls from about 9 credits to about 2.5 (seeds 811, 813, 815, 818, 819).
- **At sea it wastes the battleship's free hit.** The battleship is dearest, so fighters and cruisers die before it is touched.

Same battles under both engines, attacker's expected losses in credits per game (Probe, multi-origin mixed attacks only):

| Attacker | 0.4.5 | Now | Saved |
| --- | --- | --- | --- |
| Japan, land | 128.2 | 115.8 | **12.4** |
| Germany, land | 97.9 | 92.0 | **5.9** |
| US, land | 12.7 | 10.2 | 2.5 |
| Russia, land | 33.3 | 31.6 | 1.7 |
| UK, land | 9.0 | 9.3 | -0.2 |
| UK, sea | 19.7 | 23.0 | **-3.3** |
| Japan, sea | 12.3 | 11.6 | 0.7 |

- Net including the small sea rows: Axis about +19 credits a game, Allies about +1.
- Win chances in these battles barely moved. The gain is in surviving units.
- Japan and Germany make 24 such land attacks a game, the three Allies about 5.
- **Not shown:** that this accounts for the whole 13 points. Cheaper forecasts may also trigger extra attacks. The `b7a2d3b` and `1a441c9` runs will show the size.
- **#308** changes which fighters get carrier decks and the fallbacks for a stuck turn. I saw no sign of it in the watched games, but I did not measure it.

## (d) Ranked candidates

Ranked by my judgement of Allied gain against risk of helping the Axis. Candidates 1 to 6 are the list; 7 is an extra idea.

**1. Judge a transport's launch water at the port that needs it.** `nextPurchase`, l.1115–1126.
- Rule: when `sealiftNeed` names ports, test `safe` only on those ports' zones, and require the best of them to be under `LAUNCH_RISK`. Do not count escorts already in the zone if they can attack this turn, since they usually leave.
- If unsafe, keep the existing "destroyer or battleship first" branch, else buy troops.
- The fix must be at purchase. Units left undeployed are forfeited (`engine.ts` l.600–603).
- Evidence: Germany attacks W. Approaches in round 1 of every game, average target 15 credits (DB). Almost purely an Allied gain.

**2. Stop sending carriers and lone capital ships where submarines can reach them.** `threatened`, l.1404, used by `supportStep` l.1372.
- Rule: for a warship's support move, use the reach `strikeAt` uses (ships two zones out, aircraft three steps) instead of adjacent zones only. Refuse a zone where enemy odds against the ships that will be there exceed 1.3. A carrier never ends alone if it can stay with a warship.
- Evidence: the UK carrier sails alone to the Central Atlantic and is attacked there by Germany in round 1 of every game (DB; 16 credits, 96% German wins). In Probe 2 the UK lost 6 battleships and the US 5 carriers in 6 games, all with no other warship beside them.

**3. Cap US boats and give them a forward base.** `sealiftNeed` l.1064; `footholds` l.899 with `convoyStep` l.912.
- Rule A: count every empty boat within 4 sea steps (two turns) of the port, plus those on order. Buy only while empty boats × 2 is less than the troops waiting there. Spend the rest on troops.
- Rule B: for the US, while its home coast is more than 2 sea steps from any enemy coast, treat a friendly coast within 2 sea steps of an enemy victory city (Britain first) as a foothold. Unload there in support moves, keep the boats beside it, and let `pickupStep` launch from it.
- Evidence for A: 5.2 of the US's 16.8 purchases a game came when its empty boats already had room for all troops at its factories (Probe 2). Rule B is a design guess.

**4. No hopeless landings.** Three places cause them:
- `invasionStep` l.748–760 sends **every** boat in range at the chosen shore, even an empty one. The first boat takes it, and the rest must still land somewhere. Seed 811 r8: four UK boats sail for empty Denmark, one lands, and the other six troops are put into France at 0%. Rule: send one boat to an empty shore, otherwise the smallest set that meets the forecast bar.
- `pickupFinishStep` l.855–857 lands on any adjacent shore, even one it scored as a loss, before considering sailing on. Rule: if the best adjacent shore is below `PICKUP.win`, first try a zone with a shore that passes. Store the target `pickupStep` chose and keep to it.
- `landStep` l.792 ranks by value and ignores odds. Rule: rank by forecast win chance first.
- Evidence (DB, 600): landings against at least twice their value succeed 3 to 5% of the time. They cost the US 7.6 credits a game, the UK 6.0 and Japan 5.8.
- **Caution:** the `pickupFinishStep` fix also stops Japan's 0% landings in India. Test the three parts separately.

**5. Make pickups treat neutrals the same way at both steps.** `pickupStep` l.885 and `pickupFinishStep` l.855–860. Two options, and this one is a choice for you:
- Rule A, as documented: the finish step skips neutrals and keeps to the planned target. This removes 45% of Japan's pickup landings and almost none of the Allies'. It corrects a mismatch with the stated intent, but it also makes Japan's bot take less land.
- Rule B, better play for all: both steps allow a neutral, at `US.neutral` odds for the US and the `LOW_ODDS.neutral` win bar for the Axis, after the penalty. The US could then fetch troops for South America. Japan keeps its gains.
- Either way, stop boats piling on: once a landing passes the bar with the boats already sent, later boats look elsewhere. Rule A is probably the largest single lever on Japan's pickups (guess).

**6. Choose the loss order by forecast.** `shipLosses` l.690, extended to land attacks in `attackStep` l.660.
- Rule: compare the default with "battleship first" at sea or "tank first" on land. Take the lower expected loss if the win chance is within 1 point. Keep the last-destroyer rule.
- Expected saving per game (Probe 2; slightly flattering, since it picks the best of noisy estimates): UK sea 11.1, UK land 6.2, Russia 4.8, US 3.2, against Japan 11.6 and Germany 8.5.
- That is about 25 credits for the Allies and 20 for the Axis, so do the **sea half first**. It is nearly all UK.

**7. Allied aircraft and UK troops to Moscow (guess, optional).** `supportStep` l.1276–1292.
- Rule: when Moscow is short by `shortfall`, UK and US land-based fighters in range go there before any other support move, and UK troops in Iran or India move toward it if India keeps its guard.
- Moscow is already a key region in this code, so check first whether range or `spare` is what stops them.

**Leave alone:** Russia's round-1 counterattack on Ukraine. It looks reckless, but Axis won 70% of games with it and 85% without (471 and 129 games, a correlation).

## (e) Setup levers suggested by the games

All are guesses until run. Try them after bot fixes 1 and 2, which change the same opening.

1. **Moscow front:** +2 infantry in Moscow or Volga. Closest to what decides games.
2. **Siberia and Russian Far East:** +1 or +2 infantry. Japan took both in 12 of 12 games, usually in round 1.
3. **Atlantic submarines:** move one German submarine from Mid-Atlantic (it starts with 2). This may be unnecessary once fixes 1 and 2 are in.
4. **Japan's pickup supply:** one tank fewer in Japan (it starts with 5), or one starting transport placed farther from home. This slows the round-1 double landing.
5. **Malaya and Philippines:** +1 defender each. A pickup is judged on two units, so one more defender may fail its 75% bar.

## Suggested order of tests

1. Candidates 1 and 2 together: both are UK opening fixes with little Axis benefit.
2. Candidate 5, rule A and rule B as separate runs.
3. Candidate 6, sea half only.
4. Candidate 3A.
5. Candidate 4, one part at a time.
6. Setup levers for whatever gap remains.
