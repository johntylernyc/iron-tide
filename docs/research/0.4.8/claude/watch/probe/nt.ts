import * as N from "NEW/index.ts"; import * as A from "NEW/ai.ts";
const X = A as any, { RULES, newGame, apply, botAction, simulateBattle, isSea } = N as any;
const step = (s: any, a: any) => { for (const x of [a, ...A.botFallbacks(s)]) { try { return apply(s, x); } catch {} } throw 1; };
const seed = +process.argv[2]!, maxR = +(process.argv[3] ?? 99);
const who0 = process.argv[4] ?? "ABJ";
let s: any = newGame(seed, { research: true }), log: string[] = [], bad = false;
while (!s.winner && s.round <= maxR) {
  const p = s.active; let a: any;
  if (s.phase === "combat_move" && (who0.includes(p))) {
    let who = "";
    for (const [n, f] of [["finish", () => X.pickupFinishStep(s)], ["strike", () => X.strikeStep(s)], ["objective", () => X.objectiveStep(s)], ["invasion", () => X.invasionStep(s, A.DEFAULT_STYLE)], ["attack", () => X.attackStep(s, A.DEFAULT_STYLE)], ["engage", () => X.engageStep(s)], ["raid", () => X.raidStep(s)], ["land", () => X.landStep(s)]] as any) { if (f()) { who = n; break; } }
    a = botAction(s);
    if (a.type === "move") { const us = a.unitIds.map((i: string) => s.units.find((u: any) => u.id === i)); log.push(`   ${who}: ${us[0].loc} -> ${a.to} ${us.map((u: any) => u.type + "#" + u.id + (u.loadedOn ? "@" + u.loadedOn : "")).join(" ")}`); }
  } else a = botAction(s);
  if (s.phase === "combat" && (who0.includes(p)) && a.type === "fight" && !isSea(a.loc) && !(s.battles[a.loc]?.round > 0)) { const r = simulateBattle(s, a.loc, 100); if (r.win < 0.4) { bad = true; log.push(`   >>> BATTLE ${a.loc} win ${(100*r.win).toFixed(0)}% ${JSON.stringify(r.attStart)} vs ${JSON.stringify(r.defStart)}`); } }
  const t = `${s.round}${p}`; s = step(s, a);
  if (`${s.round}${s.active}` !== t) { if (bad || process.argv[5]) { console.log(`== seed ${seed} turn ${t}`); console.log(log.join("\n")); } log = []; bad = false; }
}
