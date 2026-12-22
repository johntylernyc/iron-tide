"""Build the 'coasts' variant from the map audit: real land-sea contacts of 8+ map units missing from the rules, plus missing passable land borders."""
import json
T = '/Users/johntyler/.claude/jobs/f89f2db1/tmp/'
f = json.load(open(T + 'audit/findings.json'))
d = json.load(open('/Users/johntyler/AA1942/packages/engine/src/data/ironTide.json'))
coast = {}
for x in f['landSeaMissing']:
    if x['len'] >= 8:
        coast.setdefault(x['r'], list(d['regions'][x['r']]['coast']))
        coast[x['r']].append(x['z'])
        print(f"coast  {x['name']:45} {x['len']:6.1f}")
links = []
for x in f['landMissing']:
    if x['len'] >= 8 and not x.get('impassable'):
        links.append([x['a'], x['b']])
        print(f"border {x['name']:45} {x['len']:6.1f}")
def write(name, regs, note):
    json.dump({"note": note, "regions": {r: {"coast": c} for r, c in regs.items()}, **({"landLinks": links} if name == 'coasts.json' else {})}, open(T + 'var/' + name, 'w'))
write('coasts.json', coast, f"map audit: {sum(len(c) - len(d['regions'][r]['coast']) for r, c in coast.items())} missing coasts + {len(links)} land borders")
write('coasts_nomoscow.json', {r: c for r, c in coast.items() if r != 'muscovy'}, "map audit coasts except Moscow's")
