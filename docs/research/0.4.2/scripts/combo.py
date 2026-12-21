"""Merge variant files: python3 combo.py out.json a.json b.json ... (land/income counts add; sea, links append; regions, toggles merge)."""
import json, sys
V = '/Users/johntyler/.claude/jobs/f89f2db1/tmp/var/'
out = {"land": {}, "sea": [], "income": {}, "regions": {}, "landLinks": [], "seaLinks": [], "toggles": {}}
notes = []
for f in sys.argv[2:]:
    v = json.load(open(V + f))
    notes.append(v.get("note", f))
    for r, us in v.get("land", {}).items():
        for t, n in us.items():
            out["land"].setdefault(r, {})[t] = out["land"].get(r, {}).get(t, 0) + n
    for r, n in v.get("income", {}).items():
        out["income"][r] = out["income"].get(r, 0) + n
    out["sea"] += v.get("sea", [])
    out["landLinks"] += v.get("landLinks", [])
    out["seaLinks"] += v.get("seaLinks", [])
    for r, p in v.get("regions", {}).items():
        out["regions"].setdefault(r, {}).update(p)
    out["toggles"].update(v.get("toggles", {}))
out["note"] = " + ".join(notes)
json.dump({k: v for k, v in out.items() if v}, open(V + sys.argv[1], 'w'))
print(sys.argv[1], out["note"])
