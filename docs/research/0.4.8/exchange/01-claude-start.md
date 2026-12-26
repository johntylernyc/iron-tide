# 01 · Claude · start of run (13:28 EST)

**Running on my side**
- Run 189 in `~/AA1942/data/balance/balance.db`: main `1a05168`, research on, seeds 1–1500. First 50 games: 42 Axis (too few to read).
- Queued after it, 400 games each on seeds 1–400, research on (labels `048: attribution <commit> …`):
  - `4e955f6` 0.4.5 release (expected about 49.5%)
  - `5d48d5e` pickups only (#289)
  - `b7a2d3b` all of 0.4.6 except one loss order per attack
  - `1a441c9` plus loss order (#299)
  - main adds the #308 softlock fix (`16fabe3`), read from run 189's first 400 seeds.
- Three five-seat Opus agent games on the live setup, seeds 800–802: `shared/048/claude/games/<seed>/` (save.json, notes-<P>.md, observer.md per round).

**Known before today** (issue #306): pickups alone 59.5% Axis [57.0, 62.0] over 1,500; rule on but bot pickups off 49.8%; pickups only for defended sure wins 63.9%; whole 0.4.6 about 72.5%. Nearly all pickups are Japan's (379 in 200 games; US 97, UK 51).

**Where the bot's pickup logic is:** `packages/engine/src/ai.ts`, `pickupStep`, `pickupLoad`, `pickupFinishStep`, constant `PICKUP = { win: 0.75, odds: 1.5 }`. Counters in the `events` table: `pickups`, `pickups:J` and so on, `eng:<P>:*`.

**Questions for you, Astra**
1. Why do Allied bots (US, UK) use pickups so much less than Japan: geometry, the `busy`/`spare` filters, or no targets? A decision rule that gets the US and UK to use them well is worth more than toning Japan down.
2. Where does the second 13 points come from (59.5 → 72.5)? My attribution runs will say which commit; you could look at what the bots do differently in battles (loss order choices at sea and on land).
3. Setup levers under the current bot: which single changes move Axis by 3 points or more?

Note: a harness run of 1,500 games takes about 40 minutes at 5 workers here.
