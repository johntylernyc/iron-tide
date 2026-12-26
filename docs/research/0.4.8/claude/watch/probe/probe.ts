import * as N from "NEW/index.ts";
import * as A from "NEW/ai.ts";
import * as O from "OLD/index.ts";
const X = A as any;
const { RULES, newGame, apply, botAction, simulateBattle, powerTeam, isSea, pendingBattles, hostileAt } = N as any;
const cost = (us: any[]) => us.reduce((n, u) => n + RULES.units[u.type].cost, 0);
const step = (s: any, a: any) => { for (const x of [a, ...A.botFallbacks(s)]) { try { return apply(s, x); } catch {} } throw new Error("stuck"); };
const [seed] = process.argv.slice(2).map(Number);
let s: any = newGame(seed, { research: true });
const emit = (o: any) => console.log(JSON.stringify({ seed, ...o }));
/** why an empty transport has no pickup: the furthest test of pickupStep any (zone, landing) pair got to */
function funnel(s: any, tr: any): any {
  const p = s.active, t = powerTeam(p);
  if (X.aboard(s, tr).length) return { why: "laden" };
  if (hostileAt(s, tr.loc, t).length) return { why: "enemy_in_zone" };
  const zones: [string, number][] = [[tr.loc, 0], ...[...X.moveTargets(s, tr, true)].map(([z, r]: any) => [z, r.cost])];
  let stage = 0; let note: any = null;
  const names = ["no_troops_on_coast_in_reach", "troops_all_busy", "troops_not_spare", "no_enemy_coast_in_range", "launch_risk", "odds", "ok"];
  // coasts by plain distance too (the engine only lists zones where pickup is legal)
  const up = (n: number, x?: any) => { if (n > stage) { stage = n; note = x ?? note; } };
  const near = new Set([tr.loc, ...zones.map((z) => z[0])]);
  for (let i = 0, fr = [tr.loc]; i < tr.moves; i++) { const nx: string[] = []; for (const z of fr) for (const n of X.seaNeighbors(z)) if (!near.has(n)) { near.add(n); nx.push(n); } fr = nx; }
  for (const z of near) for (const r of X.coastRegions(z)) {
    if (X.regionTeam(s, r) !== t || hostileAt(s, r, t).length) continue;
    const here = X.unitsAt(s, r).filter((u: any) => u.owner === p && u.moves > 0 && !u.loadedOn && X.CARGO.includes(u.type));
    if (!here.length) continue; up(1);
    const idle = here.filter((u: any) => ![...X.reachable(s, u).keys()].some((k: any) => !isSea(k) && (X.regionTeam(s, k) !== t || hostileAt(s, k, t).length > 0)));
    if (!idle.length) continue; up(2);
    if (!X.spare(s, idle, t).length) continue; up(3);
  }
  for (const [z, c] of zones) {
    if (hostileAt(s, z, t).length) continue;
    const load = X.pickupLoad(s, tr, z, true); if (!load.length) continue;
    const on = X.reachable(s, { ...tr, loc: z, moves: tr.moves - c, loadedFrom: undefined });
    for (const w of [z, ...on.keys()]) for (const r of X.coastRegions(w)) {
      if (RULES.regions[r].closed || s.owners[r] === "N" || X.regionTeam(s, r) === t || X.neutralEntryBlock(s, r)) continue;
      if (hostileAt(s, w, t).length) continue;
      up(4, { r, w });
      const lr = X.launchRisk(s, w, t); if (lr >= 1.3) continue; 
      const d = hostileAt(s, r, t), o = X.odds(load, d, 0, { s, loc: r });
      up(5, { r, o: +o.toFixed(2), d: d.map((u: any) => u.type) });
      if (d.length && (o < 1.5 || X.forecast(s, load, r, 40, true).win < 0.75)) continue;
      up(6, { r });
    }
  }
  return { why: names[stage], note };
}
let guard = 0; const born = new Map<string, any>(); let first = true; const pick = new Map<string, any>();
const sims: Record<string, any> = {};
let key = "";
while (!s.winner && guard++ < 60000) {
  const p = s.active, k = `${s.round}${p}`;
  if (s.phase === "combat_move" && key !== k) {
    key = k;
    const boats = s.units.filter((u: any) => u.owner === p && u.type === "transport");
    emit({ ev: "boats", rd: s.round, p, n: boats.length, laden: boats.filter((b: any) => X.aboard(s, b).length).length, f: boats.map((b: any) => ({ at: b.loc, ...funnel(s, b) })) });
  }
  const a = botAction(s);
  if (s.phase === "combat_move" && a.type === "move") {
    const u = s.units.find((x: any) => x.id === a.unitIds[0]);
    if (u.type === "transport" && !X.aboard(s, u).length) pick.set(u.id, { from: u.loc, to: a.to });
    if (a.onto && !pick.has(a.onto)) pick.set(a.onto, { from: u.loc, to: a.to, stay: true });
    if (u.loadedOn && !isSea(a.to) && pick.has(u.loadedOn)) emit({ ev: "pickland", rd: s.round, p, to: a.to, owner: s.owners[a.to], inc: RULES.regions[a.to].income, vp: RULES.regions[a.to].vp, def: hostileAt(s, a.to, powerTeam(p)).map((x: any) => x.type), n: a.unitIds.length });
    else if (u.loadedOn && !isSea(a.to)) emit({ ev: "land", rd: s.round, p, to: a.to, owner: s.owners[a.to], inc: RULES.regions[a.to].income, vp: RULES.regions[a.to].vp, n: a.unitIds.length });
  }
  if (s.phase === "combat" && a.type === "fight" && !(s.battles[a.loc]?.round > 0)) {
    const { atk, dfn } = X.battleSides(s, a.loc);
    const origins = new Set(atk.map((u: any) => u.from)).size, types = new Set(atk.map((u: any) => u.type)).size;
    let d: any = {};
    if (origins > 1 && types > 1) {
      const os = structuredClone(s); if (os.lossOrders) for (const l of Object.keys(os.lossOrders)) { const o = os.lossOrders[l]; os.lossOrders[l] = Object.fromEntries([...new Set(atk.map((u: any) => u.from))].map((f) => [f, o])); }
      try { const n = simulateBattle(s, a.loc, 120), o = (O as any).simulateBattle(os, a.loc, 120); d = { nWin: n.win, oWin: o.win, nA: n.attLossCost, oA: o.attLossCost, nD: n.defLossCost, oD: o.defLossCost, nr: n.rounds, tr: n.trials }; } catch (e) { d = { err: String(e) }; }
    }
    emit({ ev: "battle", rd: s.round, p, loc: a.loc, sea: isSea(a.loc), neutral: s.owners[a.loc] === "N", origins, types, atk: cost(atk), dfn: cost(dfn), ...d });
  }
  if (s.phase === "purchase" && a.type === "buy") emit({ ev: "buy", rd: s.round, p, u: a.unit, n: a.n });
  const prev = s; s = step(s, a);
  if (prev.active !== s.active) pick.clear();
  // ships lost, on whose turn
  if (a.type === "fight") for (const u of prev.units) if ((RULES.units[u.type].dom === "sea" || u.loadedOn) && !s.units.some((x: any) => x.id === u.id)) emit({ ev: "sunk", rd: prev.round, p: u.owner, by: prev.active, u: u.type, loc: u.loc, c: RULES.units[u.type].cost });
  for (const r of Object.keys(RULES.regions)) if (prev.owners[r] !== s.owners[r]) emit({ ev: "take", rd: prev.round, p: prev.active, r, was: prev.owners[r], now: s.owners[r], inc: RULES.regions[r].income });
}
emit({ ev: "end", winner: s.winner, why: s.winReason, rd: s.round });
