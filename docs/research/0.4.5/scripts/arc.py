"""Arc report for John's balance criteria: python3 arc.py [run ids...] (default: every run with per-power income)."""
import sqlite3, sys, statistics as st
DB = "/Users/johntyler/.claude/jobs/f89f2db1/tmp/v042.db"
c = sqlite3.connect(DB)
ids = [int(x) for x in sys.argv[1:]] or [r for (r,) in c.execute("select distinct run_id from incomes")]
P = ["J", "G", "B", "A", "R"]
ROUNDS = [1, 4, 8, 12, 16]

def med(xs): return st.median(xs) if xs else float("nan")

for rid in ids:
    label, = c.execute("select label from runs where id=?", (rid,)).fetchone()
    n, ax = c.execute("select count(*), avg(winner='Axis') from games where run_id=?", (rid,)).fetchone()
    if not n: continue
    print(f"\n## run {rid}: {label}  ({n} games, Axis {100*ax:.1f}%)")
    # income per power: the value at the end of that power's turn in each round, median over games still going
    inc = {}
    for seed, rnd, p, v in c.execute("select seed, round, power, income from incomes where run_id=?", (rid,)):
        inc.setdefault((p, rnd), []).append(v)
    print("median income  " + "  ".join(f"R{r:>2}" for r in ROUNDS))
    for p in P: print(f"  {p}           " + "  ".join(f"{med(inc.get((p, r), [])):>3.0f}" for r in ROUNDS))
    # spread between richest and poorest power per game per round
    per = {}
    for seed, rnd, p, v in c.execute("select seed, round, power, income from incomes where run_id=?", (rid,)):
        per.setdefault((seed, rnd), {})[p] = v
    spread = {r: [max(d.values()) - min(d.values()) for (s, rr), d in per.items() if rr == r and len(d) == 5] for r in ROUNDS}
    print("  rich-poor gap " + "  ".join(f"{med(spread[r]):>3.0f}" for r in ROUNDS))
    # Axis share of team income at the end of each round (Russia moves last)
    share = {r: [a / (a + b) for a, b in c.execute("select axis_income, allies_income from turns where run_id=? and power='R' and round=?", (rid, r)) if a + b] for r in ROUNDS}
    ahead = {r: sum(x > 0.5 for x in share[r]) / max(1, len(share[r])) for r in ROUNDS}
    print("  Axis ahead on income (% games): " + "  ".join(f"R{r}:{100*ahead[r]:.0f}" for r in ROUNDS))
    print("  Axis share of income (median): " + "  ".join(f"R{r}:{100*med(share[r]):.0f}%" for r in ROUNDS))
    # who wins by when the game ends
    rows = c.execute("select case when reason='turn limit' then 'limit' when rounds<=8 then '<=R8' when rounds<=12 then 'R9-12' else 'R13-15' end k, count(*), avg(winner='Axis') from games where run_id=? group by k", (rid,)).fetchall()
    print("  ends: " + "  ".join(f"{k} {100*n0/n:.0f}% of games, Axis {100*a:.0f}%" for k, n0, a in sorted(rows)))
    # Russia: is it fun?
    ev = dict(c.execute("select name, sum(n) from events where run_id=? and name like 'eng:%' group by name", (rid,)).fetchall())
    r4 = inc.get(("R", 4), [])
    print(f"  Russia: income<=5 at R4 in {100*sum(v <= 5 for v in r4)/max(1,len(r4)):.0f}% of games; turns with a fight {100*ev.get('eng:R:fought',0)/max(1,ev.get('eng:R:turns',1)):.0f}%; idle {100*ev.get('eng:R:idle',0)/max(1,ev.get('eng:R:turns',1)):.0f}%")
    print("  turns with a fight: " + "  ".join(f"{p} {100*ev.get(f'eng:{p}:fought',0)/max(1,ev.get(f'eng:{p}:turns',1)):.0f}%" for p in P))
