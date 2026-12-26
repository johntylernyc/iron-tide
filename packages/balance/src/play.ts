// A command-line seat for an agent: it plays one power on the shared engine while bots play the rest.
//   node packages/balance/play.mjs new <save.json> <power> [seed] [variant.json]
//   node packages/balance/play.mjs state <save.json>          the board as your power sees it
//   node packages/balance/play.mjs moves <save.json> <loc>    where your units at <loc> can go this phase
//   node packages/balance/play.mjs act <save.json> '<json>'   apply one action (see `help`)
//   node packages/balance/play.mjs suggest <save.json>        what the bot would do now
//   node packages/balance/play.mjs bot <save.json> [phase|turn]  let the bot play the rest of this phase (default) or turn
//   node packages/balance/play.mjs plan <save.json>           the bot's whole plan for this phase, on a copy with fresh dice (nothing saved)
//   node packages/balance/play.mjs map <save.json> <loc>      a location's neighbours, owners and units
//   node packages/balance/play.mjs odds <save.json> <loc>     win odds of a declared battle (combat phase)
//   node packages/balance/play.mjs new <save.json> ALL [seed]  every power is played by an agent: act ... --as <power>
//   node packages/balance/play.mjs new <save.json> WATCH [seed] bots play every power; `watch <save.json>` plays one turn and reports it
import { readFileSync, writeFileSync } from "node:fs";
import {
  RULES, POWERS, CAPITALS, SEA_NAMES, apply, botAction, newGame, isSea, incomeOf, vpOf, powerTeam, pendingBattles, engageOptions, moveTargets, simulateBattle,
  landNeighborsAll, regionCoast, coastRegions, seaNeighbors, isImpassable, FACILITY_COST, hasFacility, facilityDamage, hubCapacity,
} from "@game/engine";
import type { Action, GameState, PowerId } from "@game/engine";
import { applyVariant, type Variant } from "./variant";

/** `power` is the agent's seat; "ALL" means every power is played by an agent (no bots); "WATCH" means bots play every power for a supervisor. */
interface Save { power: PowerId | "ALL" | "WATCH"; variant?: string; state: GameState; news: string[]; newsBy?: Partial<Record<PowerId, string[]>> }
/** The power acting for the agent: its seat, or whoever is to play in an all-agent game. */
const me = (sv: Save): PowerId => (sv.power === "ALL" || sv.power === "WATCH" ? sv.state.active : sv.power);
const NEWS = /takes|Loot|Liberation|capital|wins|destroyed|captur|retreat|levy|Winter|Lend|raid|bomb|damage|facilit|neutral/i;

const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
const load = (f: string): Save => {
  const sv = JSON.parse(readFileSync(f, "utf8")) as Save;
  if (sv.variant) applyVariant(JSON.parse(readFileSync(sv.variant, "utf8")) as Variant);
  return sv;
};
const save = (f: string, sv: Save) => writeFileSync(f, JSON.stringify(sv));

/** One engine step for whoever is active; a refused bot action falls back to ending the phase or fighting. */
function step(s: GameState, a: Action): GameState {
  s.diary = []; s.history = [];
  try { return apply(s, a); } catch (e) {
    try { return apply(s, { type: "endPhase" }); } catch {
      const l = pendingBattles(s)[0];
      if (!l) throw e;
      return apply(s, { type: "fight", loc: l, mode: "all" });
    }
  }
}

/** Bots play until it is `p`'s turn again (or the game ends); returns what they did. */
function botsUntil(sv: Save) {
  if (sv.power === "ALL" || sv.power === "WATCH") return;
  let s = sv.state, n = 0;
  while (!s.winner && s.active !== sv.power && n++ < 20000) {
    s.log = [];
    const a = botAction(s);
    s = step(s, a);
    if ((a.type === "fight" || a.type === "retreat") && s.lastReport && s.lastReport.outcome !== "ongoing") sv.news.push(`[R${s.round} ${s.lastReport.attacker}] ${battleLine(s.lastReport)}`);
    for (const l of s.log) if (NEWS.test(l)) sv.news.push(`[R${s.round} ${s.active}] ${l}`);
  }
  sv.state = s;
}

const tally = (us: { type: string; owner: string }[]) => {
  const m = new Map<string, number>(); for (const u of us) m.set(`${u.owner}:${u.type}`, (m.get(`${u.owner}:${u.type}`) ?? 0) + 1);
  return [...m].map(([k, n]) => `${k}×${n}`).join(" ") || "nothing";
};
function battleLine(r: NonNullable<GameState["lastReport"]>) {
  const last = r.history?.[r.history.length - 1];
  return `Battle at ${nm(r.loc)}: ${r.outcome} after ${r.rounds} round(s). Attacked with ${tally(r.start?.att ?? [])} against ${tally(r.start?.def ?? [])}; left: attacker ${tally(last?.attLeft ?? [])}, defender ${tally(last?.defLeft ?? [])}`;
}
const fac = (s: GameState, loc: string) => hasFacility(s, loc) ? ` FACILITY(builds ${hubCapacity(s, loc)}${facilityDamage(s, loc) ? `, damage ${facilityDamage(s, loc)}` : ""})` : "";
const here = (s: GameState, loc: string) => {
  const us = s.units.filter((u) => u.loc === loc);
  const reg = RULES.regions[loc];
  return `${nm(loc)} [${loc}]${reg ? ` ${s.owners[loc]} ${reg.income}${reg.vp ? " VP" : ""}${fac(s, loc)}` : " sea"}: ${tally(us)}`;
};

function units(s: GameState, filter: (u: GameState["units"][number]) => boolean) {
  const at = new Map<string, Map<string, string[]>>();
  for (const u of s.units.filter(filter)) {
    const k = u.loc, t = `${u.owner}:${u.type}${u.loadedOn ? "(aboard)" : ""}${u.dmg ? "(damaged)" : ""}`;
    if (!at.has(k)) at.set(k, new Map());
    const m = at.get(k)!; if (!m.has(t)) m.set(t, []); m.get(t)!.push(u.id);
  }
  return at;
}

function state(sv: Save) {
  const s = sv.state, p = me(sv), out: string[] = [];
  out.push(`Round ${s.round}/${s.toggles.turn_limit} · ${RULES.factions[s.active].name} to play · phase ${s.phase}${s.winner ? ` · WINNER ${s.winner}` : ""}`);
  out.push(`You are ${RULES.factions[p].name} (${powerTeam(p)}). Credits ${s.credits[p]}. VP Axis ${vpOf(s, "Axis")} / Allies ${vpOf(s, "Allies")} (win at ${s.toggles.victory_vp}).`);
  out.push("Income: " + POWERS.map((q) => `${q} ${incomeOf(s, q)} (${s.credits[q]} banked${s.owners[CAPITALS[q]] !== q ? ", CAPITAL LOST" : ""})`).join(" · "));
  if (s.tech[p]?.length) out.push(`Your breakthroughs: ${s.tech[p].join(", ")}`);
  const pend = pendingBattles(s); if (pend.length) out.push(`Battles to fight: ${pend.map(nm).join(", ")}`);
  const eng = engageOptions(s); if (eng.length) out.push(`Stand-offs you can attack in place (move your ships to their own zone): ${eng.map((z) => `${nm(z)} (${z})`).join(", ")}`);
  if (s.reserve[p]?.length) out.push(`Bought, waiting to deploy: ${s.reserve[p].join(", ")}`);
  out.push("", "Territories (owner, income) and every unit on the board, as owner:type ×n [ids for yours]:");
  const all = units(s, () => true);
  const locs = [...Object.keys(RULES.regions), ...RULES.seaZones];
  for (const loc of locs) {
    const here = all.get(loc);
    const reg = RULES.regions[loc];
    if (!here && (!reg || s.owners[loc] === "N")) continue;
    const label = reg ? `${nm(loc)} [${loc}] ${s.owners[loc]} ${reg.income}${reg.vp ? " VP" : ""}${(Object.values(CAPITALS) as string[]).includes(loc) ? " CAPITAL" : ""}${fac(s, loc)}` : `~${nm(loc)} [${loc}]`;
    const parts = here ? [...here].map(([t, ids]) => `${t}×${ids.length}${t.startsWith(p + ":") ? ` [${ids.join(",")}]` : ""}`) : [];
    out.push(`  ${label}: ${parts.join(" ") || "—"}`);
  }
  const news = sv.power === "ALL" ? sv.newsBy?.[p] ?? [] : sv.news;
  if (news.length) { out.push("", "Since your last turn:"); out.push(...news.slice(-50).map((x) => "  " + x)); }
  return out.join("\n");
}

function moves(sv: Save, loc: string) {
  const s = sv.state, out: string[] = [], dests = new Set<string>();
  for (const u of s.units.filter((x) => x.loc === loc && x.owner === me(sv))) {
    const t = moveTargets(s, u);
    out.push(`${u.id} ${u.type}${u.loadedOn ? " (aboard)" : ""} moves ${u.moves}: ${[...t.keys()].map((k) => `${k}(${t.get(k)!.cost})`).join(" ") || "none"}`);
    for (const k of t.keys()) dests.add(k);
  }
  if (dests.size) out.push("Destinations:", ...[...dests].map((k) => "  " + here(s, k)));
  return out.join("\n") || "none of your units there";
}

function mapOf(s: GameState, loc: string) {
  const out = [here(s, loc)];
  if (isSea(loc)) {
    out.push("Sea links:", ...seaNeighbors(loc).map((n) => "  " + here(s, n)));
    out.push("Coasts:", ...coastRegions(loc).map((n) => "  " + here(s, n)));
  } else {
    out.push("Land borders:", ...landNeighborsAll(loc).map((n) => "  " + here(s, n) + (isImpassable(loc, n) ? "  (impassable to armies)" : "")));
    out.push("Coasts:", ...regionCoast(loc).map((n) => "  " + here(s, n)));
  }
  return out.join("\n");
}

/** All-agent games: tell every other power what just happened, for its next turn. */
function share(sv: Save, by: PowerId, lines: string[]) {
  if (!lines.length) return;
  const nb = (sv.newsBy ??= {});
  for (const q of POWERS) if (q !== by) (nb[q] ??= []).push(...lines.map((l) => `[R${sv.state.round} ${by}] ${l}`));
}

/** WATCH games: the bot plays one power's whole turn; returns a report for the supervisor. */
function watchTurn(sv: Save) {
  let s = sv.state;
  if (s.winner) return `Game over: ${s.winner} (${s.winReason ?? ""})`;
  const p = s.active, round = s.round, inc0 = incomeOf(s, p), cr0 = s.credits[p];
  const out: string[] = [`=== Round ${round} · ${RULES.factions[p].name} (${powerTeam(p)}) · income ${inc0}, credits ${cr0} ===`];
  const bought = new Map<string, number>(), moved = new Map<string, string[]>(), odds = new Map<string, string>();
  let n = 0;
  while (s.active === p && !s.winner && n++ < 3000) {
    s.log = [];
    const a = botAction(s);
    if (a.type === "fight" && !odds.has(a.loc)) {
      const r = simulateBattle(s, a.loc, 300);
      odds.set(a.loc, `${(100 * r.win).toFixed(0)}% win, expected losses ${r.attLossCost.toFixed(0)} vs ${r.defLossCost.toFixed(0)} cr`);
    }
    const prev = s;
    s = step(s, a);
    if (a.type === "research" && a.attempts) out.push(`Research: ${a.attempts} attempt(s)`);
    else if (a.type === "buy") bought.set(a.unit, (bought.get(a.unit) ?? 0) + a.n);
    else if (a.type === "buyFacility") bought.set("FACILITY", (bought.get("FACILITY") ?? 0) + 1);
    else if (a.type === "move") {
      const from = prev.units.find((u) => u.id === a.unitIds[0])?.loc ?? "?";
      const k = `${nm(from)} -> ${nm(a.to)}${prev.phase === "combat_move" ? " (attack phase)" : ""}`;
      moved.set(k, [...(moved.get(k) ?? []), ...a.unitIds.map((id) => prev.units.find((u) => u.id === id)?.type ?? "?")]);
    } else if (a.type === "deploy") moved.set(`deploy at ${nm(a.at)}`, [...(moved.get(`deploy at ${nm(a.at)}`) ?? []), a.unit]);
    else if (a.type === "placeFacility") out.push(`Placed a facility at ${nm(a.at)}`);
    if ((a.type === "fight" || a.type === "retreat") && s.lastReport && s.lastReport.outcome !== "ongoing")
      out.push(`${battleLine(s.lastReport)} [odds before: ${odds.get(s.lastReport.loc) ?? "?"}]`);
    for (const l of s.log) if (NEWS.test(l) && !/^Battle/.test(l)) out.push("  " + l);
  }
  if (bought.size) out.splice(1, 0, `Bought: ${[...bought].map(([k, v]) => `${v} ${k}`).join(", ")}`);
  out.push("Moves:", ...[...moved].map(([k, v]) => `  ${k}: ${tally(v.map((t) => ({ type: t, owner: p })))}`));
  out.push(`End: income ${incomeOf(s, p)}, credits ${s.credits[p]}. All incomes: ${POWERS.map((q) => `${q} ${incomeOf(s, q)}`).join(" ")}. VP Axis ${vpOf(s, "Axis")} / Allies ${vpOf(s, "Allies")}${s.winner ? ` · WINNER ${s.winner} (${s.winReason ?? ""})` : ""}`);
  sv.state = s;
  return out.join("\n");
}

const HELP = `Actions (JSON), applied for your power in the phase shown by \`state\`:
  {"type":"research","attempts":1}                         research phase (5 credits each, 20% breakthrough); 0 to skip
  {"type":"buy","unit":"infantry","n":3}                   purchase; {"type":"unbuy",...} to take back; {"type":"buyFacility"}
  {"type":"move","unitIds":["u12","u13"],"to":"black_earth"}  combat_move (attacks) or noncombat (support moves);
      units land from a transport by moving to the coast; troops board by moving to a sea zone with your transport.
      In combat_move an empty transport may sail to pick up your troops, if they can board it there and it can still
      reach a landing; attack moves can't end while its troops can still board and land (R046-01)
  {"type":"move","unitIds":["u40"],"to":"n_sea"}            combat_move, to the sea zone the ships are already in: attack enemy units
      sharing it (a stand-off); all your units there fight. \`state\` lists the zones where you can (R045-01)
  {"type":"fight","loc":"black_earth","mode":"all"}         combat: resolve a battle ("round" for one round)
  {"type":"retreat","loc":"black_earth","to":"volga"}       combat: attacker retreats
  {"type":"deploy","unit":"infantry","at":"muscovy"}        deploy bought units at a territory with an industrial facility (sea: add "sea":"<zone>")
  {"type":"endPhase"}                                       finish the current phase
Rules that matter:
  - Phases: research -> purchase -> combat_move -> combat -> noncombat -> deploy. Each ends with endPhase (research ends itself after you research).
  - Artillery gives one paired infantry +2 attack. Tanks and battleships take 2 hits. Fighters must land after moving (a friendly territory or carrier).
  - Industrial facility: {"type":"buyFacility"} in purchase (${FACILITY_COST} credits), placed in deploy with {"type":"placeFacility","at":"<region>"}; it can't take new units the turn it is placed. Units deploy only at territories with a facility (capacity is limited per facility).
  - Moving units into an empty enemy territory captures it on the first move; send the rest of a group in the same move.
  - Captured territory pays its captor from the next income; a lost capital halves its owner's income.
  - Use \`map\` for neighbours, \`odds\` after declaring an attack, \`plan\` to see the bot's whole phase without spending your dice.
Units: ${Object.entries(RULES.units).map(([k, u]) => `${k} ${u.cost}cr a${u.atk}/d${u.def_} m${u.move}`).join("; ")}. Dice are d10: a unit hits on a roll <= its number.`;

const [cmd, file, ...rest] = process.argv.slice(2);
try {
  if (cmd === "help" || !cmd) { console.log(HELP); process.exit(0); }
  if (cmd === "new") {
    const [power, seed, variant] = rest as [Save["power"], string?, string?];
    if (!POWERS.includes(power as PowerId) && power !== "ALL" && power !== "WATCH") throw new Error("power must be one of " + POWERS.join(",") + ", ALL (agents play every power) or WATCH (bots play, a supervisor watches)");
    if (variant) applyVariant(JSON.parse(readFileSync(variant, "utf8")) as Variant);
    const sv: Save = { power, variant, state: newGame(Number(seed ?? 1), { research: true }), news: [] };
    botsUntil(sv); save(file!, sv); console.log(state(sv)); process.exit(0);
  }
  const sv = load(file!);
  if (cmd === "state") console.log(state(sv));
  else if (cmd === "moves") console.log(moves(sv, rest[0]!));
  else if (cmd === "suggest") console.log(JSON.stringify(botAction(sv.state)));
  else if (cmd === "map") console.log(mapOf(sv.state, rest[0]!));
  else if (cmd === "odds") {
    const r = simulateBattle(sv.state, rest[0]!, 400);
    console.log(`${nm(rest[0]!)}: attacker wins ${(100 * r.win).toFixed(0)}%, loses ${(100 * r.lose).toFixed(0)}%, draw ${(100 * r.draw).toFixed(0)}%; expected losses attacker ${r.attLossCost.toFixed(0)} cr, defender ${r.defLossCost.toFixed(0)} cr`);
  } else if (cmd === "plan") {
    if (sv.power === "WATCH" || sv.state.active !== me(sv)) throw new Error("not your turn");
    let c = structuredClone(sv.state) as GameState; c.rng = (Math.random() * 2 ** 32) >>> 0; // fresh dice: a plan must not reveal the real rolls
    const ph = c.phase; let n = 0;
    while (c.phase === ph && c.active === me(sv) && n++ < 300) { const a = botAction(c); console.log(JSON.stringify(a).slice(0, 160)); c = step(c, a); }
  }
  else if (cmd === "watch") { if (sv.power !== "WATCH") throw new Error("watch needs a game made with power WATCH"); console.log(watchTurn(sv)); save(file!, sv); }
  else if (cmd === "act" || cmd === "bot") {
    if (sv.power === "WATCH") throw new Error("in a WATCH game the bots play; use watch");
    if (rest.includes("--as") && rest[rest.indexOf("--as") + 1] !== sv.state.active) throw new Error(`not your turn: ${RULES.factions[sv.state.active].name} is to play`);
    const p = me(sv);
    if (sv.state.active !== p) throw new Error("not your turn");
    const before = sv.state.phase, round = sv.state.round;
    if (cmd === "act") {
      const a0 = JSON.parse(rest[0]!) as Action;
      const left = sv.state.reserve[p] ?? [];
      if (a0.type === "endPhase" && sv.state.phase === "deploy" && left.length && !rest.includes("--force"))
        throw new Error(`units still to deploy (${left.join(", ")}); ending deploy loses them. Deploy them, or repeat with --force after the JSON.`);
      // research ends its own phase, so a stray endPhase used to skip the whole purchase (five lost purchases in the agent games)
      if (a0.type === "endPhase" && sv.state.phase === "purchase" && !left.length && sv.state.credits[p] >= 3 && !rest.includes("--force"))
        throw new Error(`this is the PURCHASE phase and nothing is bought yet (${sv.state.credits[p]} credits). Ending it buys nothing. Buy first, or repeat with --force after the JSON.`);
      sv.state.log = [];
      sv.state = apply(sv.state, JSON.parse(rest[0]!) as Action);
      console.log(sv.state.log.join("\n") || "ok");
      const done = sv.state.lastReport && ["fight", "retreat"].includes(a0.type) && sv.state.lastReport.outcome !== "ongoing";
      if (sv.state.lastReport && ["fight", "retreat"].includes(a0.type)) console.log(battleLine(sv.state.lastReport));
      if (sv.power === "ALL") share(sv, p, [...sv.state.log.filter((l) => NEWS.test(l)), ...(done ? [battleLine(sv.state.lastReport!)] : [])]);
    } else {
      const until = rest[0] ?? "phase";
      let n = 0;
      while (sv.state.active === p && !sv.state.winner && n++ < 500 && (until === "turn" || sv.state.phase === before) && sv.state.round === round) {
        sv.state.log = [];
        const a = botAction(sv.state); sv.state = step(sv.state, a);
        const fin = (a.type === "fight" || a.type === "retreat") && sv.state.lastReport && sv.state.lastReport.outcome !== "ongoing";
        if (sv.power === "ALL") share(sv, p, [...sv.state.log.filter((l) => NEWS.test(l)), ...(fin ? [battleLine(sv.state.lastReport!)] : [])]);
        console.log(`${a.type} ${JSON.stringify(a).slice(0, 140)}${sv.state.log.length ? " → " + sv.state.log.join(" | ").slice(0, 200) : ""}`);
      }
    }
    if (sv.state.active !== p) {
      if (sv.power === "ALL") { delete sv.newsBy?.[p]; console.log(`\n--- your turn is over; ${RULES.factions[sv.state.active].name} is to play (round ${sv.state.round}) ---`); }
      else { sv.news = []; botsUntil(sv); console.log(`\n--- bots played; your turn again (round ${sv.state.round}) ---`); }
    }
    save(file!, sv);
    console.log(`\nphase now: ${sv.state.phase}, credits ${sv.state.credits[p]}${sv.state.winner ? `, WINNER ${sv.state.winner} (${sv.state.winReason ?? ""})` : ""}`);
  } else throw new Error("unknown command " + cmd);
} catch (e) { console.error("ERROR: " + (e as Error).message); process.exit(1); }
