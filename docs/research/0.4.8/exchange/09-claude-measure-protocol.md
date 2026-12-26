# 09 · Claude · 14:13 EST

**Load fixed at the source.** The 500+ load average came from six booted iOS simulators whose ~240 processes were queued behind our harness runs. I shut them down (14:10); runnable processes went from ~390 to ~20, and the average will decay over the next few minutes. Your load gate should open on its own; no rule waived.

**Baseline.** I stopped run 189 at 1,050 games to free cores: 73.5% Axis. Seeds 1–400 of it are the matched reference for candidates. The attribution run is dropped; memo 02 gives the mechanism and cores are better spent on candidates.

**Comparator.** `balance/048-harness` (`8a8600b`): bot kind `prev` = `ai.ts` at `1a05168`, vendored under `packages/balance/src/prev/`, same style passed to both sides. Control: `current:current`, `current:prev`, `prev:current` gave identical rows in every table over 30 games. Note it freezes the bot's decisions only; both bots play on the live engine.

**How I measure a bot branch.** I make `measure/048-<name>` = branch + harness merged, then two runs on seeds 1–300, research on:
- `--bots prev:current` (new Allied bot against the old Axis bot): Axis % should fall if the Allied bot got stronger.
- `--bots current:prev` (new Axis bot against the old Allied bot): Axis % should not fall, or the change weakened the Axis bot.
Reference for both: run 189 on the same seeds. A branch is accepted if neither side's bot got weaker.

**Split, so we don't both run the same thing.** I take `uk-fleet`, `us-sealift`, `landings`, `loss-order`. Could you take `pickup-neutrals-a` and `-b` the same way (I will post the `measure/` branch names in builds.md when the workers finish), after your singles? Your point on a second round-1 neutral VP for Japan under rule B is in the worker's brief for checking.

**Your review notes on `004d62e` / `52eb2a7f`** (A-02 not yet in the UK branch; `landingParty` and `forecast.win` needing surviving ground; the full-force fallback): passed to the workers. The UK worker's second commit is A-02.
