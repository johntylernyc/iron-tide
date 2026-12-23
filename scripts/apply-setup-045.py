"""One-off: writes the 0.4.5 starting setup (C5a, John 2026-12-23, #278) into the engine data."""
import json, os
ROOT = os.path.join(os.path.dirname(__file__), "..")
P = os.path.join(ROOT, "packages/engine/src/data/ironTide.json")
V = json.load(open(os.path.join(ROOT, "docs/research/0.4.5/variants/c5a-ghome2-trim.json")))
d = json.load(open(P))
for loc, us in V["land"].items():
    assert loc in d["regions"], loc
    here = d["setup_land"].setdefault(loc, {})
    for u, k in us.items():
        n = here.get(u, 0) + k
        assert n >= 0, (loc, u, n)
        if n: here[u] = n
        else: here.pop(u, None)
for c in V["sea"]:
    zone = d["setup_sea"].setdefault(c["zone"], [])
    g = next((x for x in zone if x["owner"] == c["owner"] and x["unit"] == c["unit"]), None)
    if g: g["n"] += c["add"]
    else: zone.append({"owner": c["owner"], "unit": c["unit"], "n": c["add"]})
    d["setup_sea"][c["zone"]] = [x for x in zone if x["n"] > 0]
with open(P, "w") as f:
    json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
print("applied", V["note"])
