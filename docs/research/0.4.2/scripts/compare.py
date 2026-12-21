"""Compare variant runs against baseline run 188 (main, research on) on the same seeds."""
import sqlite3, math, sys
BASE = ("/Users/johntyler/AA1942/data/balance/balance.db", 188)
V = "/Users/johntyler/.claude/jobs/f89f2db1/tmp/v042.db"
PAC = {"hawaii", "midway", "wake", "c_pac", "pac_n1", "pac_n2", "pac_n3", "pac_n4", "e_pac", "pac_coast", "marianas_sea", "marianas", "sunward_isles", "pacific_slope", "carolines", "n_pac"}

def stats(db, run, seeds):
    c = sqlite3.connect(db)
    q = f"select seed, winner, capitals_lost from games where run_id={run} and seed in ({','.join(map(str, seeds))})"
    rows = c.execute(q).fetchall()
    n = len(rows)
    ax = sum(r[1] == "Axis" for r in rows) / n
    mo = sum('"R"' in r[2] for r in rows) / n
    be = sum('"G"' in r[2] for r in rows) / n
    to = sum('"J"' in r[2] for r in rows) / n
    pac = c.execute(f"select count(*) from battles where run_id={run} and attacker in ('A','J') and loc in ({','.join(repr(p) for p in PAC)}) and seed in ({','.join(map(str, seeds))})").fetchone()[0] / n
    early = c.execute(f"select count(distinct seed) from battles where run_id={run} and attacker in ('A','J') and loc in ({','.join(repr(p) for p in PAC)}) and round<=4 and seed in ({','.join(map(str, seeds))})").fetchone()[0] / n
    ci = 1.96 * math.sqrt(ax * (1 - ax) / n)
    return n, ax, ci, mo, be, to, pac, early

def main():
    v = sqlite3.connect(V)
    runs = v.execute("select r.id, r.label, count(g.seed) from runs r join games g on g.run_id=r.id group by r.id having count(g.seed) > 0").fetchall()
    print(f"{'run':28} {'games':>5} {'Axis%':>6} {'±95':>5} {'Moscow':>7} {'Berlin':>7} {'Tokyo':>6} {'PacBattles/g':>12} {'PacFight<=R4':>12}")
    for rid, label, n in runs:
        seeds = [s for (s,) in v.execute(f"select seed from games where run_id={rid}")]
        b = stats(*BASE, seeds)
        print(f"{'  base same seeds':28} {b[0]:5} {100*b[1]:6.1f} {100*b[2]:5.1f} {100*b[3]:7.1f} {100*b[4]:7.1f} {100*b[5]:6.1f} {b[6]:12.2f} {100*b[7]:11.1f}%")
        r = stats(V, rid, seeds)
        print(f"{label:28} {r[0]:5} {100*r[1]:6.1f} {100*r[2]:5.1f} {100*r[3]:7.1f} {100*r[4]:7.1f} {100*r[5]:6.1f} {r[6]:12.2f} {100*r[7]:11.1f}%")

main()
