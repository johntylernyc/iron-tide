"""Writes the 0.4.5 round-1 setup variants (starting units only; 0.4.2 rules unchanged)."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "variants")
os.makedirs(OUT, exist_ok=True)
V = {
    "g-home": {"note": "Germany: +3 infantry, +1 tank in Germany", "land": {"rhineland": {"infantry": 3, "tank": 1}}},
    "g-east": {"note": "Germany: eastern front +2 inf, +1 art, +2 tank (Poland, Balkans)",
               "land": {"vistula": {"infantry": 2, "artillery": 1, "tank": 1}, "danube": {"tank": 1}}},
    "g-med": {"note": "Italy: +2 inf, +1 tank; a German transport and destroyer in the central Med",
              "land": {"boot": {"infantry": 2, "tank": 1}},
              "sea": [{"zone": "med_c", "owner": "G", "unit": "transport", "add": 1}, {"zone": "med_c", "owner": "G", "unit": "destroyer", "add": 1}]},
    "j-aggr": {"note": "Japan: Manchuria +2 inf +1 tank, +1 transport in the Sea of Japan",
               "land": {"manchu_steppe": {"infantry": 2, "tank": 1}}, "sea": [{"zone": "japan_sea", "owner": "J", "unit": "transport", "add": 1}]},
    "r-lean": {"note": "Russia: -2 infantry in Moscow, -1 tank in the Urals", "land": {"muscovy": {"infantry": -2}, "ural_belt": {"tank": -1}}},
    "a-slow": {"note": "US: -2 inf East Coast, -2 inf -1 art West Coast, -1 destroyer W. Atlantic",
               "land": {"atl_seaboard": {"infantry": -2}, "pacific_slope": {"infantry": -2, "artillery": -1}},
               "sea": [{"zone": "nw_atl", "owner": "A", "unit": "destroyer", "add": -1}]},
    "b-thin": {"note": "UK: -2 inf India, -1 tank Britain, -1 destroyer NE Atlantic",
               "land": {"raj": {"infantry": -2}, "brit_isles": {"tank": -1}}, "sea": [{"zone": "ne_atl", "owner": "B", "unit": "destroyer", "add": -1}]},
}


def merge(*names, note):
    out = {"note": note, "land": {}, "sea": []}
    for n in names:
        for loc, us in V[n].get("land", {}).items():
            for u, k in us.items():
                out["land"].setdefault(loc, {})
                out["land"][loc][u] = out["land"][loc].get(u, 0) + k
        out["sea"] += V[n].get("sea", [])
    return out


V["c-east-jap"] = merge("g-east", "j-aggr", note="g-east + j-aggr")
V["c-axis-us"] = merge("g-east", "j-aggr", "a-slow", note="g-east + j-aggr + a-slow")
V["c-med-uk"] = merge("g-home", "g-med", "j-aggr", "b-thin", note="g-home + g-med + j-aggr + b-thin")
for k, v in V.items():
    with open(os.path.join(OUT, f"{k}.json"), "w") as f:
        json.dump(v, f, indent=1)
print(" ".join(V))
