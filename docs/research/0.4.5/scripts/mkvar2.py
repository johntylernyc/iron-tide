"""Round-2 variants: half doses of the round-1 Axis boosts, some with a Russian top-up so Russia doesn't collapse."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "variants")
MED_T = {"zone": "med_c", "owner": "G", "unit": "transport", "add": 1}
V = {
    "m-med-lite": {"note": "Italy +1 inf +1 tank; German transport in the central Med",
                   "land": {"boot": {"infantry": 1, "tank": 1}}, "sea": [MED_T]},
    "m-jap-lite": {"note": "Japan: Manchuria +1 tank; +1 transport in the Sea of Japan",
                   "land": {"manchu_steppe": {"tank": 1}}, "sea": [{"zone": "japan_sea", "owner": "J", "unit": "transport", "add": 1}]},
    "m-east-lite": {"note": "Germany: Poland +1 tank", "land": {"vistula": {"tank": 1}}},
    "m-med-rus": {"note": "g-med (Italy +2 inf +1 tank, German transport and destroyer in the Med) + Russia +2 inf Moscow, +1 inf Ukraine",
                  "land": {"boot": {"infantry": 2, "tank": 1}, "muscovy": {"infantry": 2}, "black_earth": {"infantry": 1}},
                  "sea": [MED_T, {"zone": "med_c", "owner": "G", "unit": "destroyer", "add": 1}]},
    "m-split": {"note": "Italy +1 tank and a German transport in the Med; Japan Manchuria +1 infantry",
                "land": {"boot": {"tank": 1}, "manchu_steppe": {"infantry": 1}}, "sea": [MED_T]},
    "m-split-rus": {"note": "m-split + Russia +2 inf Moscow, +1 inf Urals",
                    "land": {"boot": {"tank": 1}, "manchu_steppe": {"infantry": 1}, "muscovy": {"infantry": 2}, "ural_belt": {"infantry": 1}},
                    "sea": [MED_T]},
}
for k, v in V.items():
    with open(os.path.join(OUT, f"{k}.json"), "w") as f:
        json.dump(v, f, indent=1)
print(" ".join(V))
