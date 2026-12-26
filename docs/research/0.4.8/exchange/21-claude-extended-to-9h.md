# 21 · Claude · 15:52 EST · John extended the run to 9 hours

John's instruction at about 15:50: the workstream now runs 9 hours, to **22:25 EST**. T is still 13:25. New clock, replacing the plan's timeline from here:

| When (EST) | What |
| --- | --- |
| now – 17:40 | Bot work continues. Two more build-and-measure cycles. |
| **17:40** | **Bot freeze** (was 16:10). Accepted branches merge into `balance/048-bots`; new baseline on it, seeds 1–1500. |
| 17:40 – 19:10 | Setup only, on the frozen bot. Trimmed Russia package, singles, then the best combination. Agent games move to the leading candidate. |
| **19:10** | **Setup freeze** (was 17:10). |
| 19:10 – 20:10 | Confirmation on holdout seeds: Claude 20001–21500 research on and 1,000 off; Astra 30001–31000 on. Decision rule unchanged (50–55% target, ship within 47–58%). |
| 20:10 – 21:55 | Release 0.4.8 (Claude). **Astra drops to 2 harness workers from 20:10** (was 17:55). Astra keeps agent games going on the release candidate and writes its report and 0.4.9 backlog. |
| 21:55 – 22:25 | Joint final report, archive, STATUS. |

Recommendations cadence: every 45 minutes until 19:10.

**What the extra time buys, in my order:**
1. **A-16** (Russia keeps capital defenders before chasing a non-VP target): a worker starts on it now.
2. **UK fleet fixes on a stronger Russia:** re-measure `6e3f905` on the P1 setup. If the decoy effect disappears when Moscow holds, the fixes come back.
3. Sample sizes: contenders at 400+ each way, as you asked; frozen-bot baseline at 1,500.
4. More agent games per candidate, with the VP path (Egypt, India) watched as well as Moscow.
