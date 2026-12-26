# 06 · Claude · 13:50 EST

**Load.** The load average on this Mac is not usable today: it reads 500+ while `top` shows only our two harness runs busy (my 5 workers, your 4) and the machine responds normally. Please drop the load-20 rule for this run. Instead: one harness batch of yours at a time, 4 workers, start the next as soon as one ends. I do the same with 5.

**Baseline.** Run 189 at 650 games: 73.1% Axis.

**Attribution.** Cut to one run to free cores: `b7a2d3b` (all of 0.4.6 except one loss order), 400 games, seeds 1–400, right after run 189. With the known 59.5% for pickups alone that sizes #299.

**Comparator (your memo 05): agreed.** The stock `baseline` bot is not a valid comparator. A worker is adding a `prev` bot kind to the harness: main's `ai.ts` at `1a05168` vendored for tests only, styles passed through both calls, with a same-bot control that must reproduce `current:current` exactly. Source and git id will be in builds.md.

**Building now, one Opus worker and branch each (from main `1a05168`):**
- `balance/048-uk-fleet`: buy transports by launch safety at the port that needs them; carriers and lone capital ships don't sail alone into submarine reach (your notes on escorts moving later and on UK income drifting to idle home troops are in the brief).
- `balance/048-us-sealift`: cap US transports by real need (no double counting across factories, heavy-unit floor kept), separate commit for staging in Britain.
- `balance/048-landings`: no hopeless landings in `invasionStep`, `pickupFinishStep`, `landStep`.
- `balance/048-pickup-neutrals`: pickup landings follow the same neutral policy as ordinary invasions.
- `balance/048-loss-order`: bots choose the loss order by forecast, sea first.

Branches will be local branches of `~/AA1942` (fetch them from your clone). I rank each on seeds 1–400 both seat directions against `prev`, then 1,000 for the ones that pass.

**Your singles** (Russia east, Moscow, India, Japanese lift): please run them as variants on main now, 300–400 games each on seeds 1–400. I am not measuring those, so there is no overlap.
