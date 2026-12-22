"""Where two runs differ: python3 diff.py 'label A' 'label B' [powers]"""
import sqlite3, sys
V = sqlite3.connect('/Users/johntyler/.claude/jobs/f89f2db1/tmp/v042.db')
ids = {l: i for i, l in V.execute("select id, label from runs")}
a, b = ids[sys.argv[1]], ids[sys.argv[2]]
pw = sys.argv[3] if len(sys.argv) > 3 else "ABJGR"
P = ",".join(repr(p) for p in pw)
na = V.execute(f"select count(*) from games where run_id={a}").fetchone()[0]
nb = V.execute(f"select count(*) from games where run_id={b}").fetchone()[0]
def q(sql, run, n):
    return {tuple(r[:-1]): r[-1] / n for r in V.execute(sql.format(run=run))}
sql = "select attacker, loc, count(*) from battles where run_id={run} and attacker in (" + P + ") group by attacker, loc"
x, y = q(sql, a, na), q(sql, b, nb)
print("battles per game, biggest changes")
for k in sorted(set(x) | set(y), key=lambda k: -abs(y.get(k, 0) - x.get(k, 0)))[:22]:
    print(f"  {k}  {x.get(k, 0):.2f} -> {y.get(k, 0):.2f}")
sql = "select power, unit, sum(n) from purchases where run_id={run} group by power, unit"
x, y = q(sql, a, na), q(sql, b, nb)
print("purchases per game, changes over 0.7")
for k in sorted(x):
    if abs(y.get(k, 0) - x[k]) > 0.7: print(f"  {k}  {x[k]:.1f} -> {y.get(k, 0):.1f}")
