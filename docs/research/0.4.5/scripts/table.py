"""One row per run against the 0.4.2 baseline on the same seeds (research on unless the run says off).
python3 table.py [label pattern, default '045 %'] [baseline run id, default 58]"""
import sqlite3, sys, math, statistics as st
DB = "/Users/johntyler/.claude/jobs/f89f2db1/tmp/v042.db"
c = sqlite3.connect(DB)
pat = sys.argv[1] if len(sys.argv) > 1 else "045 %"
BASE = int(sys.argv[2]) if len(sys.argv) > 2 else 58
CAP = {"R": "Moscow", "G": "Berlin", "J": "Tokyo", "B": "London", "A": "Wash."}


def med(xs): return st.median(xs) if xs else float("nan")


def row(rid, seeds):
    q = f"seed in ({','.join(map(str, seeds))})"
    g = c.execute(f"select winner, rounds, reason, capitals_lost from games where run_id={rid} and {q} and error is null").fetchall()
    n = len(g)
    dec = [x for x in g if x[0] in ("Axis", "Allies")]
    ax = sum(x[0] == "Axis" for x in dec) / max(1, len(dec))
    ci = 1.96 * math.sqrt(ax * (1 - ax) / max(1, len(dec)))
    caps = {k: sum(f'"{k}"' in (x[3] or "") for x in g) / max(1, n) for k in CAP}
    early = [x for x in dec if x[1] <= 8 and x[2] != "turn limit"]
    limit = [x for x in dec if x[2] == "turn limit"]
    share = {}
    for r in (4, 8, 16):
        share[r] = med([a / (a + b) for a, b in c.execute(f"select axis_income, allies_income from turns where run_id={rid} and power='R' and round={r} and {q}") if a + b])
    r4 = [v for (v,) in c.execute(f"select income from incomes where run_id={rid} and power='R' and round=4 and {q}")]
    per = {}
    for seed, p, v in c.execute(f"select seed, power, income from incomes where run_id={rid} and round=8 and {q}"):
        per.setdefault(seed, {})[p] = v
    gap = med([max(d.values()) - min(d.values()) for d in per.values() if len(d) == 5])
    return dict(n=n, ax=ax, ci=ci, caps=caps, early=(len(early) / max(1, len(dec)), sum(x[0] == "Axis" for x in early) / max(1, len(early))),
                limit=sum(x[0] == "Axis" for x in limit) / max(1, len(limit)), share=share,
                r4=sum(v <= 5 for v in r4) / max(1, len(r4)), gap=gap, rounds=sum(x[1] for x in g) / max(1, n))


runs = c.execute("select id, label from runs where label like ? order by id", (pat,)).fetchall()
print(f"{'run':>4} {'label':34} {'n':>5} {'Axis%':>6} {'±':>4} {'Δbase':>6} {'Moscow':>6} {'Berlin':>6} {'Tokyo':>6} {'London':>6} "
      f"{'≤R8 (share, Axis%)':>18} {'limit Ax%':>9} {'AxInc R4/R8/R16':>16} {'R≤5@R4':>6} {'gap R8':>6} {'rnds':>5}")
for rid, label in runs:
    seeds = [s for (s,) in c.execute("select seed from games where run_id=? and error is null", (rid,))]
    if not seeds: continue
    b, r = row(BASE, seeds), row(rid, seeds)
    for name, x in (("  base (same seeds)", b), (label, r)):
        print(f"{rid if x is r else '':>4} {name[:34]:34} {x['n']:>5} {100*x['ax']:>6.1f} {100*x['ci']:>4.1f} {100*(x['ax']-b['ax']):>+6.1f} "
              f"{100*x['caps']['R']:>6.1f} {100*x['caps']['G']:>6.1f} {100*x['caps']['J']:>6.1f} {100*x['caps']['B']:>6.1f} "
              f"{100*x['early'][0]:>8.0f}% {100*x['early'][1]:>7.0f}% {100*x['limit']:>9.0f} "
              f"{100*x['share'][4]:>5.0f}/{100*x['share'][8]:.0f}/{100*x['share'][16]:.0f}% {100*x['r4']:>6.0f} {x['gap']:>6.0f} {x['rounds']:>5.1f}")
