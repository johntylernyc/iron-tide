"""Session 2, step 4: Axis-leaning additions on top of C4, for the new #267 bots (feat/045-bots)."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "variants")
c4 = json.load(open(os.path.join(OUT, "c4-med-road-garrisons.json")))
ADD = {
    "g-home": ({"rhineland": {"infantry": 3, "tank": 1}}, []),
    "g-east-lite": ({"vistula": {"infantry": 1, "tank": 1}, "rhineland": {"infantry": 2}}, []),
    "a-slow": ({"atl_seaboard": {"infantry": -2}, "pacific_slope": {"infantry": -2, "artillery": -1}},
               [{"zone": "nw_atl", "owner": "A", "unit": "destroyer", "add": -1}]),
    "b-thin": ({"raj": {"infantry": -2}, "brit_isles": {"tank": -1}},
               [{"zone": "ne_atl", "owner": "B", "unit": "destroyer", "add": -1}]),
}


def build(name, parts):
    land = {k: dict(v) for k, v in c4["land"].items()}
    sea = list(c4["sea"])
    for p in parts:
        l, s = ADD[p]
        for loc, us in l.items():
            for u, k in us.items():
                land.setdefault(loc, {})
                land[loc][u] = land[loc].get(u, 0) + k
        sea += s
    v = {"note": f"C4 + {' + '.join(parts)}", "land": land, "sea": sea}
    with open(os.path.join(OUT, f"{name}.json"), "w") as f:
        json.dump(v, f, indent=1)
    return name


names = [build("c4-ghome", ["g-home"]), build("c4-geast", ["g-east-lite"]), build("c4-aslow", ["a-slow"]),
         build("c4-trim", ["a-slow", "b-thin"]), build("c4-ghome-trim", ["g-home", "a-slow", "b-thin"])]
print(" ".join(names))
