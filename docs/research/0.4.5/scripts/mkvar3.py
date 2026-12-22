"""Structural variants from the Opus analysis of the baseline agent games (play045/base)."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "variants")
STRUCT_LAND = {"raj": {"infantry": 2, "artillery": 1}, "irrawaddy": {"infantry": 1}, "black_earth": {"infantry": 2},
               "vistula": {"infantry": 1}, "danube": {"infantry": 1}}
STRUCT_SEA = [{"zone": "approaches", "owner": "B", "unit": "transport", "add": 2},
              {"zone": "nw_atl", "owner": "A", "unit": "transport", "add": 1}]
V = {
    "s-struct": {"note": "Opus structural fixes: 2 UK transports in the Western Approaches, +1 US transport W. Atlantic, India +2 inf +1 art, Burma +1 inf, Ukraine +2 inf; offset Poland and Balkans +1 inf each",
                 "land": STRUCT_LAND, "sea": STRUCT_SEA},
}
med = {"boot": {"infantry": 2, "tank": 1}}
land = {k: dict(v) for k, v in STRUCT_LAND.items()}
land.update(med)
V["s-struct-med"] = {"note": "s-struct + g-med (Italy +2 inf +1 tank, German transport and destroyer in the central Med)",
                     "land": land, "sea": STRUCT_SEA + [{"zone": "med_c", "owner": "G", "unit": "transport", "add": 1},
                                                       {"zone": "med_c", "owner": "G", "unit": "destroyer", "add": 1}]}
for k, v in V.items():
    with open(os.path.join(OUT, f"{k}.json"), "w") as f:
        json.dump(v, f, indent=1)
print(" ".join(V))
