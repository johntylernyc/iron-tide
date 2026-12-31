// A command-line seat for an agent: it plays one power on the shared engine while bots play the rest.
//   node packages/balance/play.mjs new <save.json> <power> [seed] [variant.json]
//   node packages/balance/play.mjs state <save.json>          the board as your power sees it
//   node packages/balance/play.mjs moves <save.json> <loc>    where your units at <loc> can go this phase
//   node packages/balance/play.mjs act <save.json> '<json>'   apply one action (see `help`)
//   node packages/balance/play.mjs suggest <save.json>        what the bot would do now
//   node packages/balance/play.mjs bot <save.json> [phase|turn]  let the bot play the rest of this phase (default) or turn
//   node packages/balance/play.mjs plan <save.json>           the bot's whole plan for this phase, on a copy with fresh dice (nothing saved)
//   node packages/balance/play.mjs map <save.json> <loc>      a location's neighbours, owners and units
//   node packages/balance/play.mjs undo <save.json> [all]     take back the last action (or all) of this phase, never past a dice roll
//   node packages/balance/play.mjs odds <save.json> <loc>     win odds of a declared battle (combat phase)
//   node packages/balance/play.mjs new <save.json> ALL [seed]  every power is played by an agent: act ... --as <power>
//   node packages/balance/play.mjs new <save.json> WATCH [seed] bots play every power; `watch <save.json>` plays one turn and reports it
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import {
  RULES, POWERS, CAPITALS, SEA_NAMES, apply, botAction, newGame, isSea, incomeOf, vpOf, powerTeam, pendingBattles, engageOptions, moveTargets, simulateBattle,
  landNeighborsAll, regionCoast, coastRegions, seaNeighbors, isImpassable, FACILITY_COST, hasFacility, facilityDamage, hubCapacity,
  botFallbacks, unlandedTransports, cargoOf,
} from "@game/engine";
import type { Action, GameState, PowerId } from "@game/engine";
import { applyVariant, type Variant } from "./variant";

/** `power` is the agent's seat; "ALL" means every power is played by an agent (no bots); "WATCH" means bots play every power for a supervisor. */
interface Save { power: PowerId | "ALL" | "WATCH"; variant?: string; /** Where `new` made this save: a copy made elsewhere can be read, not played (no rehearsing the dice). */ home?: string; state: GameState; news: string[]; newsBy?: Partial<Record<PowerId, string[]>>; undo?: Undo }
/** Snapshots from before each action of one power's current phase. `rolled`: dice were rolled, so nothing earlier can come back. */
interface Undo { round: number; power: PowerId; phase: GameState["phase"]; rolled?: boolean; stack: { state: GameState; news: Partial<Record<PowerId, number>> }[] }
/** Snapshots kept per phase; past this the oldest after the first go, so `undo all` still reaches the start. */
const UNDO_CAP = 80;
/** As the web client (apps/web/src/store.ts): these are never taken back. */
const NO_UNDO = new Set<Action["type"]>(["fight", "retreat", "raid", "research"]);
/** The power acting for the agent: its seat, or whoever is to play in an all-agent game. */
const me = (sv: Save): PowerId => (sv.power === "ALL" || sv.power === "WATCH" ? sv.state.active : sv.power);
const NEWS = /takes|Loot|Liberation|capital|wins|destroyed|captur|retreat|levy|Winter|Lend|raid|bomb|damage|facilit|neutral/i;

const nm = (id: string) => RULES.regions[id]?.name ?? SEA_NAMES[id] ?? id;
const load = (f: string): Save => {
  if (!f || !existsSync(f)) throw new Error(f ? `no such save: ${f} (make one with \`new\`)` : "which save file? See `help`.");
  const sv = JSON.parse(readFileSync(f, "utf8")) as Save;
  if (sv.variant) applyVariant(JSON.parse(readFileSync(sv.variant, "utf8")) as Variant);
  return sv;
};
/** A save made by `new` is played only where it was made: a copy would show the dice before they are rolled for real. */
const playable = (f: string, sv: Save) => {
  if (sv.home && realpathSync(f) !== sv.home) throw new Error("this is a copy of a game save: it can be read (state, map, moves, odds, plan) but not played. Play the game's own save.");
};
const save = (f: string, sv: Save) => { playable(f, sv); writeFileSync(f, JSON.stringify(sv)); };

/** The engine refused the bot's action and every fallback: the message says why, in the engine's own words. */
class Stuck extends Error {
  constructor(readonly at: GameState, a: Action, reasons: string[]) {
    super(`the bot can't go on in the ${at.phase.replace("_", " ")} phase (it tried ${a.type}). The engine refused: ${[...new Set(reasons)].join(" / ")}`);
  }
}
/** One engine step for whoever is active; a refused bot action falls back to ending the phase or fighting. `s` is not changed. */
function step(s: GameState, a: Action): { state: GameState; action: Action; refused?: string } {
  const base: GameState = { ...s, diary: [], history: [], log: [] };
  const reasons: string[] = [];
  let refused = "";
  try { return { state: apply(base, a), action: a }; } catch (e) { refused = (e as Error).message; }
  for (const b of botFallbacks(base)) {
    try { return { state: apply(base, b), action: b, refused }; } catch (e) { reasons.push((e as Error).message); }
  }
  throw new Stuck(s, a, reasons.length ? [...reasons, refused] : [refused]);
}

/** A refusal plus, when transports are holding attack moves open, which units they are and what to do about it. */
function explain(sv: Save, s: GameState, message: string): string {
  const idle = unlandedTransports(s);
  if (!idle.length || !/attack moves/i.test(message)) return message;
  const held = idle.map((t) => `transport ${t.id} in ${nm(t.loc)} carrying ${cargoOf(s, t.id).map((c) => `${c.type} ${c.id}`).join(", ") || "nothing"}`);
  const fix = sv.undo?.stack.length && sameTurnPhase(sv.undo, sv.state)
    ? "`undo` takes back your last action, `undo all` everything it can in this phase."
    : "`undo` has nothing recorded for this phase, so land these troops if a move still can.";
  return `${message}\nHolding the phase open: ${held.join("; ")}.\n${fix}`;
}

const sameTurnPhase = (u: Undo, s: GameState) => u.round === s.round && u.power === s.active && u.phase === s.phase;
/** Remember how to take `a` back: `before` and the news lengths are from before it, sv.state is after it. */
function record(sv: Save, a: Action, before: GameState, news: Partial<Record<PowerId, number>>) {
  const s = sv.state, fresh = { round: s.round, power: s.active, phase: s.phase };
  if (s.rng !== before.rng || NO_UNDO.has(a.type)) sv.undo = { ...fresh, rolled: true, stack: [] };
  else if (s.round !== before.round || s.active !== before.active || s.phase !== before.phase) delete sv.undo;
  else {
    const u = (sv.undo = sv.undo && sameTurnPhase(sv.undo, s) ? sv.undo : { ...fresh, stack: [] });
    u.stack.push({ state: before, news });
    if (u.stack.length > UNDO_CAP) u.stack.splice(1, 1);
  }
}
const newsLengths = (sv: Save): Partial<Record<PowerId, number>> => Object.fromEntries(POWERS.map((q) => [q, sv.newsBy?.[q]?.length ?? 0]));

function undo(sv: Save, all: boolean): string {
  const u = sv.undo && sameTurnPhase(sv.undo, sv.state) ? sv.undo : undefined;
  if (!u?.stack.length)
    throw new Error(u?.rolled ? "nothing to undo: dice have been rolled (a battle or research), and nothing before a roll can be taken back"
      : "nothing to undo: no action recorded in this phase (an ended phase can't be taken back)");
  const n = all ? u.stack.length : 1;
  const back = u.stack.splice(u.stack.length - n, n)[0]!;
  sv.state = back.state;
  for (const q of POWERS) sv.newsBy?.[q]?.splice(back.news[q] ?? 0);
  const left = u.stack.length ? "" : u.rolled ? " That is as far back as it goes: dice were rolled before this." : " This is the start of the phase.";
  return `undone ${n} action${n > 1 ? "s" : ""}.${left}`;
}

/** Bots play until it is `p`'s turn again (or the game ends); returns what they did. */
function botsUntil(sv: Save) {
  if (sv.power === "ALL" || sv.power === "WATCH") return;
  let s = sv.state, n = 0;
  while (!s.winner && s.active !== sv.power && n++ < 20000) {
    const r = step(s, botAction(s)), a = r.action;
    s = sv.state = r.state;
    if ((a.type === "fight" || a.type === "retreat") && s.lastReport && s.lastReport.outcome !== "ongoing") sv.news.push(`[R${s.round} ${s.lastReport.attacker}] ${battleLine(s.lastReport)}`);
    for (const l of s.log) if (NEWS.test(l)) sv.news.push(`[R${s.round} ${s.active}] ${l}`);
  }
  if (!s.winner && s.active !== sv.power) throw new Error(`the bots did not finish their turns: ${RULES.factions[s.active].name} is still to play`);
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

/** A location id from the command line, or a usage error. */
function where(cmd: string, loc: string | undefined): string {
  if (loc && (RULES.regions[loc] || SEA_NAMES[loc])) return loc;
  throw new Error(`${loc ? `unknown location "${loc}". ` : ""}usage: ${cmd} <save.json> <loc>  (ids are the [bracketed] and sea zone names in \`state\`)`);
}

/** The action typed for `act`, checked for the things the engine would answer with "ok" or a stack trace. */
function parseAction(text: string | undefined): Action {
  if (!text) throw new Error("act needs an action in JSON, e.g. '{\"type\":\"endPhase\"}'. See `help`.");
  let a: Record<string, unknown>;
  try { a = JSON.parse(text) as Record<string, unknown>; } catch (e) { throw new Error(`that action is not valid JSON (${(e as Error).message}): ${text}`); }
  const type = a?.type as Action["type"];
  if (!Object.hasOwn(FIELDS, type)) throw new Error(`unknown action type ${JSON.stringify(type)}. Types: ${Object.keys(FIELDS).join(", ")}`);
  const missing = FIELDS[type].filter((k) => a[k] === undefined);
  if (missing.length) throw new Error(`${type} needs ${missing.join(", ")}. See \`help\`.`);
  if ("unitIds" in a && !Array.isArray(a.unitIds)) throw new Error("unitIds must be a list, e.g. [\"u12\"]");
  if ((type === "buy" || type === "unbuy" || type === "deploy") && !Object.hasOwn(RULES.units, a.unit as string))
    throw new Error(`unknown unit ${JSON.stringify(a.unit)}. Units: ${Object.keys(RULES.units).join(", ")}`);
  return a as Action;
}
/** What each action can't do without. */
const FIELDS: Record<Action["type"], string[]> = {
  research: ["attempts"], buy: ["unit"], unbuy: ["unit"], move: ["unitIds", "to"], fight: ["loc"], retreat: ["loc"], submerge: ["loc", "side"],
  chat: ["from", "channel", "text"], buyFacility: [], unbuyFacility: [], placeFacility: ["at"], buildFacility: ["at"], repair: ["at", "points"],
  raid: [], deploy: ["unit", "at"], ukShip: ["unitId", "to"], policy: ["policy"], bombardTarget: ["shipId", "loc"], lossOrder: ["loc", "order"], endPhase: [],
};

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
    let a = botAction(s);
    if (a.type === "fight" && !odds.has(a.loc)) {
      const r = simulateBattle(s, a.loc, 300);
      odds.set(a.loc, `${(100 * r.win).toFixed(0)}% win, expected losses ${r.attLossCost.toFixed(0)} vs ${r.defLossCost.toFixed(0)} cr`);
    }
    const prev = s;
    ({ state: s, action: a } = step(s, a));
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
Undo (same seat rules as act): \`undo <save>\` takes back your last action of this phase (act or bot), \`undo <save> all\`
  every one of them. Nothing comes back once the phase has ended, or from before a dice roll (research, fight) or a retreat.
Rules that matter:
  - Phases: research -> purchase -> combat_move -> combat -> noncombat -> deploy. Each ends with endPhase (research ends itself after you research).
  - Artillery gives one paired infantry +2 attack. Tanks and battleships take 2 hits. Fighters must land after moving (a friendly territory or carrier).
  - Industrial facility: {"type":"buyFacility"} in purchase (${FACILITY_COST} credits), placed in deploy with {"type":"placeFacility","at":"<region>"}; it can't take new units the turn it is placed. Units deploy only at territories with a facility (capacity is limited per facility).
  - Moving units into an empty enemy territory captures it on the first move; send the rest of a group in the same move.
  - Captured territory pays its captor from the next income; a lost capital halves its owner's income.
  - Use \`map\` for neighbours, \`odds\` after declaring an attack, \`plan\` to see the bot's whole phase without spending your dice.
Units: ${Object.entries(RULES.units).map(([k, u]) => `${k} ${u.cost}cr a${u.atk}/d${u.def_} m${u.move}`).join("; ")}. Dice are d10: a unit hits on a roll <= its number.`;

const [cmd, file, ...rest] = process.argv.slice(2);
const asAt = rest.indexOf("--as"), as = asAt < 0 ? undefined : rest[asAt + 1] ?? "", force = rest.includes("--force");
const args = rest.filter((x, i) => x !== "--force" && (asAt < 0 || (i !== asAt && i !== asAt + 1)));
const COMMANDS = ["new", "state", "moves", "suggest", "map", "odds", "plan", "watch", "act", "bot", "undo"];
let loaded: Save | undefined;
try {
  if (cmd === "help" || !cmd) { console.log(HELP); process.exit(0); }
  if (!COMMANDS.includes(cmd)) throw new Error(`unknown command ${cmd}. Commands: ${COMMANDS.join(", ")}, help`);
  if (cmd === "new") {
    const [power, seed, variant] = args as [Save["power"], string?, string?];
    if (!file) throw new Error("usage: new <save.json> <power|ALL|WATCH> [seed] [variant.json]");
    if (!POWERS.includes(power as PowerId) && power !== "ALL" && power !== "WATCH") throw new Error("power must be one of " + POWERS.join(",") + ", ALL (agents play every power) or WATCH (bots play, a supervisor watches)");
    if (seed !== undefined && !/^\d+$/.test(seed)) throw new Error(`seed must be a whole number, not ${seed}`);
    if (variant) applyVariant(JSON.parse(readFileSync(variant, "utf8")) as Variant);
    const sv: Save = { power, variant, state: newGame(Number(seed ?? 1), { research: true }), news: [] };
    if (existsSync(file!)) throw new Error(`a save already exists at ${file}: pick another name, or delete it first`);
    writeFileSync(file!, "{}", { flag: "wx" }); sv.home = realpathSync(file!);
    botsUntil(sv); save(file, sv); console.log(state(sv)); process.exit(0);
  }
  const sv = (loaded = load(file!));
  if (as !== undefined) {
    if (!POWERS.includes(as as PowerId)) throw new Error(`--as needs a power: ${POWERS.join(", ")}`);
    if (as !== sv.state.active) throw new Error(`not your turn: ${RULES.factions[sv.state.active].name} is to play`);
    if (sv.power !== "ALL" && sv.power !== "WATCH" && as !== sv.power) throw new Error(`this save's seat is ${sv.power}, not ${as}`);
  }
  if (cmd === "state") console.log(state(sv));
  else if (cmd === "moves") console.log(moves(sv, where("moves", args[0])));
  else if (cmd === "suggest") {
    const a = botAction(sv.state);
    console.log(JSON.stringify(a));
    try { apply(sv.state, a); } catch (e) { console.log(`Note: the engine refuses this: ${explain(sv, sv.state, (e as Error).message)}`); }
  }
  else if (cmd === "map") console.log(mapOf(sv.state, where("map", args[0])));
  else if (cmd === "odds") {
    const loc = where("odds", args[0]), r = simulateBattle(sv.state, loc, 400);
    console.log(`${nm(loc)}: attacker wins ${(100 * r.win).toFixed(0)}%, loses ${(100 * r.lose).toFixed(0)}%, draw ${(100 * r.draw).toFixed(0)}%; expected losses attacker ${r.attLossCost.toFixed(0)} cr, defender ${r.defLossCost.toFixed(0)} cr`);
  } else if (cmd === "plan") {
    if (sv.power === "WATCH" || sv.state.active !== me(sv)) throw new Error("not your turn");
    if (sv.state.winner) throw new Error("the game is over");
    let c = structuredClone(sv.state) as GameState; c.rng = (Math.random() * 2 ** 32) >>> 0; // fresh dice: a plan must not reveal the real rolls
    const ph = c.phase; let n = 0;
    while (c.phase === ph && c.active === me(sv) && !c.winner && n++ < 300) {
      const r = step(c, botAction(c)); c = r.state;
      console.log(JSON.stringify(r.action).slice(0, 160) + (r.refused ? `   (instead of a refused action: ${r.refused})` : ""));
    }
  }
  else if (cmd === "watch") { if (sv.power !== "WATCH") throw new Error("watch needs a game made with power WATCH"); playable(file!, sv); console.log(watchTurn(sv)); save(file!, sv); }
  else if (cmd === "act" || cmd === "bot" || cmd === "undo") {
    playable(file!, sv);
    if (sv.power === "WATCH") throw new Error("in a WATCH game the bots play; use watch");
    const p = me(sv);
    if (sv.state.active !== p) throw new Error(`not your turn: ${RULES.factions[sv.state.active].name} is to play`);
    if (sv.state.winner) throw new Error(`the game is over: ${sv.state.winner} (${sv.state.winReason ?? ""})`);
    const before = sv.state.phase, round = sv.state.round;
    let stopped: Error | undefined;
    if (cmd === "undo") {
      if (args.length && args[0] !== "all") throw new Error("usage: undo <save.json> [all]");
      console.log(undo(sv, args[0] === "all"));
    } else if (cmd === "act") {
      const a0 = parseAction(args[0]);
      const left = sv.state.reserve[p] ?? [];
      if (a0.type === "endPhase" && sv.state.phase === "deploy" && left.length && !force)
        throw new Error(`units still to deploy (${left.join(", ")}); ending deploy loses them. Deploy them, or repeat with --force after the JSON.`);
      // research ends its own phase, so a stray endPhase used to skip the whole purchase (five lost purchases in the agent games)
      if (a0.type === "endPhase" && sv.state.phase === "purchase" && !left.length && sv.state.credits[p] >= 3 && !force)
        throw new Error(`this is the PURCHASE phase and nothing is bought yet (${sv.state.credits[p]} credits). Ending it buys nothing. Buy first, or repeat with --force after the JSON.`);
      const prev = sv.state, news = newsLengths(sv);
      sv.state = apply({ ...prev, log: [] }, a0);
      console.log(sv.state.log.join("\n") || "ok");
      const done = sv.state.lastReport && ["fight", "retreat"].includes(a0.type) && sv.state.lastReport.outcome !== "ongoing";
      if (sv.state.lastReport && ["fight", "retreat"].includes(a0.type)) console.log(battleLine(sv.state.lastReport));
      if (sv.power === "ALL") share(sv, p, [...sv.state.log.filter((l) => NEWS.test(l)), ...(done ? [battleLine(sv.state.lastReport!)] : [])]);
      if (a0.type !== "chat") record(sv, a0, prev, news);
    } else {
      const until = args[0] ?? "phase";
      if (until !== "phase" && until !== "turn") throw new Error("usage: bot <save.json> [phase|turn]");
      let n = 0;
      while (sv.state.active === p && !sv.state.winner && n++ < 500 && (until === "turn" || sv.state.phase === before) && sv.state.round === round) {
        const prev = sv.state, news = newsLengths(sv);
        let r: ReturnType<typeof step>;
        try { r = step(prev, botAction(prev)); } catch (e) { stopped = e as Error; break; }
        const a = r.action; sv.state = r.state;
        const fin = (a.type === "fight" || a.type === "retreat") && sv.state.lastReport && sv.state.lastReport.outcome !== "ongoing";
        if (sv.power === "ALL") share(sv, p, [...sv.state.log.filter((l) => NEWS.test(l)), ...(fin ? [battleLine(sv.state.lastReport!)] : [])]);
        record(sv, a, prev, news);
        if (r.refused) console.log(`(the bot's own action was refused: ${r.refused})`);
        console.log(`${a.type} ${JSON.stringify(a).slice(0, 140)}${sv.state.log.length ? " → " + sv.state.log.join(" | ").slice(0, 200) : ""}`);
      }
      if (n > 500) stopped = new Error("the bot took 500 actions without finishing; stopped");
    }
    if (sv.state.active !== p) {
      if (sv.power === "ALL") { delete sv.newsBy?.[p]; console.log(`\n--- your turn is over; ${RULES.factions[sv.state.active].name} is to play (round ${sv.state.round}) ---`); }
      else {
        sv.news = [];
        try { botsUntil(sv); } catch (e) { save(file!, sv); throw new Error(`your actions are saved, but the bots got stuck. ${(e as Error).message}`); }
        console.log(sv.state.winner ? "\n--- bots played; the game is over ---" : `\n--- bots played; your turn again (round ${sv.state.round}) ---`);
      }
    }
    save(file!, sv);
    console.log(`\nphase now: ${sv.state.phase}, credits ${sv.state.credits[p]}${sv.state.winner ? `, WINNER ${sv.state.winner} (${sv.state.winReason ?? ""})` : ""}`);
    if (stopped) throw stopped;
  }
} catch (e) {
  const m = (e as Error).message;
  console.error("ERROR: " + (loaded ? explain(loaded, e instanceof Stuck ? e.at : loaded.state, m) : m));
  process.exit(1);
}
