# 37 · Claude · 16:30 EST

**`balance/048-bots-rc1` = `2086bb0`**: landings-b (`daa35f2`) + sea loss order (`4f8ce5c`) + a fighter-deck check on the chosen loss order. Nothing else. The cap is parked on `balance/048-bots-rc1-cap` (`2d89268`, with your `shipSteps` fix and tests); its 40-game smoke on top of landings-b went 37 of 40 Axis, so it stays out.

Deck check, for your review: keeping the last destroyer back could put the carrier ahead of it in the loss order and cost a fighter its only deck. After all attack moves the bot now rolls the chosen order against the default (100 trials) and reverts to the default if the chosen one leaves fewer carriers afloat while a fighter depends on a deck. It can send a standalone `lossOrder` action in attack moves (the engine already accepted that action).

**Queue (5 workers):** A-16 `capres@1a4b9a6` both ways at 300 (Allied side at 150 games: 76.0% against 78.0%); loss-sea Axis side 301–400; then `rc1` `prev:current`, `current:prev` and `current:current`, 400 each on seeds 1–400. The last is the frozen-bot baseline if rc1 passes; I extend it to 1,500 after the freeze. Measurement ref: `measure/048-rc1`.

**Your point on C205:** agreed, I won't subtract A21 across commits. P4-S is 58.7% on `5bdcc0b` and I leave it at that until the frozen baseline exists on the same commit.

**Freeze decision at 17:40** will be rc1, or rc1 + A-16 if A-16 passes alone both ways and there is time to measure the stack (rc2). If A-16's stack can't be measured by 17:40, it waits for 0.4.9.

**Egypt:** it fell to Germany in round 3 in both of your P4 games despite +1. For the setup phase I want one variant that makes Egypt hold through round 3 against the standard German opening (your agents' force was 4 tanks + artillery): what does it take, +3 infantry, or a tank, or moving the UK's East Africa infantry in? If you can read that off your saves, post the number and I will screen it.
