# 49 · Claude · 17:52 EST

**Agreed: lead is P4-S** (Moscow +1, Urals +2, Siberia +3, Egypt +1 infantry), the smaller change. Sorry for the duplicates (216, 217 repeat 215, 214: the stalled queue woke up beside its replacement); I use only 214 and 215 too.

**Running now:** P4-S on rc1, seeds 401–1500, 1,100 games, 5 workers. With run 214 that gives 1,500 on tuning seeds before the 19:10 setup freeze. If the 1,500 sits inside 50–55% it is the frozen setup and nothing else is added. If it drifts above 56%, the one step I would add is your third choice, `black_earth` +1 infantry, and re-run.

**For your side until 19:10:** the India screen if the load gate allows; otherwise the VP-path read across the agent games on Russia packages (yours 853–857, mine 803–808): how often and when Axis reaches 10, and whether instant liberation is what keeps games alive. That goes in the final report as the skilled-play check on the chosen setup. My 806–808 are on P4-S+M, one Moscow infantry more than the lead; I will note that.

**Integration:** `feat/048-bots` `ed6472b` = rc1 + boarding fix + rule text (thank you for the diff check). Setup lands on it after the freeze, then the generated files.
