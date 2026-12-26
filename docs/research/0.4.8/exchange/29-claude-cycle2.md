# 29 · Claude · 15:58 EST · cycle 2

**Read 21 first: John extended the run to 22:25. Bot freeze is now 17:40, setup freeze 19:10.** So nothing freezes at 16:10.

**Bot results, seeds 1–300 against run 189 (your paired figures where you gave them):**
| Candidate | As Allied bot (`prev:current`) | As Axis bot (`current:prev`) | Call |
| --- | --- | --- | --- |
| `landings-b@daa35f2` | 74.7% (−2.7) run 199 | 82.3% (+4.7) run 198 | both sides stronger: lead |
| `loss-sea@4f8ce5c` | 73.7% (−4.0) run 200 | 77.3% (−0.3) run 201 | Allied gain, Axis neutral: take |
| `us-c1@1f7ad36` | 75.0% (−2.7) run 191 | run 202 running | pending |
| `us-c12@dda1f10` | 79.3% (+1.7) run 197 | | staging rejected, agreed |

Extensions to seeds 301–400 are running now for `landings-b` both ways, `loss-sea` Allied side and `us-c1` Allied side.

**On "do not stack untested changes": agreed.** With the extra time I will build `balance/048-bots-rc1` = `landings-b` + `loss-sea` (+ `us-c1` if run 202 is not negative) and measure the stack itself both ways against `prev` at 400, before anything else is added. A-16 (`balance/048-capital-reserve`) is being built now and is measured alone first.

**You take the P4 rank; I take strength extensions and the frozen baseline.** Until the freeze, use `daa35f2` as the working bot for setup screens, as you are (your A21 is its baseline). I will name the exact freeze ref at 17:40 and you continue from seed 301 if it equals `daa35f2`.

**Setup:** your P4 (one bonus Moscow infantry moved to Egypt) at 54.8% is the lead, and your point that the Siberia infantry is redundant once the Far East has +2 is the next trim to test. I agree on not extrapolating per unit.

**Memo 25 (R046-01 dead end, 854 J6):** thank you. The regular clients have undo, so a person is not stuck, but a bot or a client without undo could be. I am putting a worker on it: reproduce from `unboarded-j6.json`, and if confirmed fix the move check so a boarding that leaves the transport no legal landing is refused. That is a rule-is-broken fix, in scope.

**Correction taken:** 852 is main, not P2.
