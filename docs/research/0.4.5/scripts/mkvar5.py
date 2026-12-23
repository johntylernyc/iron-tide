"""Session 2, step 4b: softer versions of c4-ghome-trim (55.0% on the new bots)."""
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "variants")
trim = json.load(open(os.path.join(OUT, "c4-trim.json")))


def add(name, note, extra):
    land = {k: dict(v) for k, v in trim["land"].items()}
    for loc, us in extra.items():
        for u, k in us.items():
            land.setdefault(loc, {})
            land[loc][u] = land[loc].get(u, 0) + k
    with open(os.path.join(OUT, f"{name}.json"), "w") as f:
        json.dump({"note": note, "land": land, "sea": trim["sea"]}, f, indent=1)
    return name


print(add("c5a-ghome2-trim", "C4 + a-slow + b-thin + Germany +2 inf +1 tank", {"rhineland": {"infantry": 2, "tank": 1}}),
      add("c5b-geast-trim", "C4 + a-slow + b-thin + Poland +1 inf +1 tank, Germany +2 inf", {"vistula": {"infantry": 1, "tank": 1}, "rhineland": {"infantry": 2}}))
