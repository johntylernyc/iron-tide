// second pass: loss-order alternatives per battle, pickup kind (sail/stay), UK round-1 boats, warship losses, boats bought by need
import * as N from "NEW/index.ts"; import * as A from "NEW/ai.ts";
const X = A as any, { RULES, newGame, apply, botAction, simulateBattle, isSea, powerTeam } = N as any;
const step = (s: any, a: any) => { for (const x of [a, ...A.botFallbacks(s)]) { try { return apply(s, x); } catch {} } throw 1; };
const seed = +process.argv[2]!; let s: any = newGame(seed, { research: true });
const emit = (o: any) => console.log(JSON.stringify({ seed, ...o })); const pick = new Map<string, string>(); const plan = new Map<string, any>();
const T = Object.keys(RULES.units); const rate = (s: any, loc: string, o?: string[]) => { const g = structuredClone(s); if (o) (g.lossOrders ??= {})[loc] = o; const r = simulateBattle(g, loc, 120); return { w: r.win / r.trials, l: r.attLossCost }; };
while (!s.winner) {
  const p = s.active, a = botAction(s);
  if (s.phase === "purchase" && a.type === "buy" && a.unit === "transport" && "AB".includes(p)) {
    const boats = s.units.filter((u: any) => u.owner === p && u.type === "transport"), empty = boats.filter((b: any) => !X.aboard(s, b).length).length + s.reserve[p].filter((x: string) => x === "transport").length;
    const troops = s.units.filter((u: any) => u.owner === p && X.CARGO.includes(u.type) && !u.loadedOn && s.heldHubs.includes(u.loc)).length;
    emit({ ev: "boatbuy", rd: s.round, p, empty, total: boats.length, troops });
  }
  if (s.phase === "deploy" && a.type === "deploy" && a.unit === "transport") emit({ ev: "launch", rd: s.round, p, sea: a.sea, risk: +X.launchRisk(s, a.sea, powerTeam(p)).toFixed(2) });
  if (s.phase === "combat_move" && a.type === "move") {
    const u = s.units.find((x: any) => x.id === a.unitIds[0]);
    if (u.type === "transport" && !X.aboard(s, u).length) pick.set(u.id, "sail");
    if (a.onto && !pick.has(a.onto)) pick.set(a.onto, "stay");
    if (u.loadedOn && !isSea(a.to) && pick.has(u.loadedOn)) emit({ ev: "pick", rd: s.round, p, to: a.to, kind: pick.get(u.loadedOn) });
  }
  if (s.phase === "combat" && a.type === "fight" && !(s.battles[a.loc]?.round > 0)) {
    const { atk } = X.battleSides(s, a.loc), ty = new Set(atk.map((u: any) => u.type));
    if (ty.size > 1) {
      const sea = isSea(a.loc), base = rate(s, a.loc), cand: Record<string, string[]> = {};
      const def = (N as any).effectiveLossOrder?.(s, a.loc) ?? X.defaultLossOrder(s.policy);
      const soak = sea ? "battleship" : "tank"; if (ty.has(soak)) cand.soak = [soak, ...def.filter((x: string) => x !== soak)];
      if (ty.has("fighter") && ty.has("cruiser")) cand.fighterLate = [...def.filter((x: string) => x !== "fighter" && x !== "transport" && x !== "battleship"), "fighter", "battleship"];
      let best = base, name = "default"; for (const [k, o] of Object.entries(cand)) { const r = rate(s, a.loc, o); if (r.w >= base.w - 0.01 && r.l < best.l) { best = r; name = k; } }
      emit({ ev: "lo", rd: s.round, p, sea, loc: a.loc, base: base.l, best: best.l, name });
    }
  }
  const prev = s; s = step(s, a); if (prev.active !== s.active) pick.clear();
  if (a.type === "fight") for (const u of prev.units) if (["carrier", "battleship", "cruiser", "destroyer", "transport"].includes(u.type) && u.owner !== prev.active && !s.units.some((x: any) => x.id === u.id)) {
    emit({ ev: "caught", rd: prev.round, p: u.owner, u: u.type, by: prev.active, loc: u.loc, alone: !prev.units.some((x: any) => x.loc === u.loc && x.id !== u.id && x.owner !== prev.active && powerTeam(x.owner === "N" ? "A" : x.owner) === powerTeam(u.owner) && !x.loadedOn && RULES.units[x.type].dom === "sea" && x.type !== "transport") }); }
}
emit({ ev: "end" });
