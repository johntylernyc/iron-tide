// A command-line seat for an agent: it plays one power on the shared engine while bots play the rest.
//   node packages/balance/play.mjs new <save.json> <power> [seed] [variant.json]
//   node packages/balance/play.mjs state <save.json>          the board as your power sees it
//   node packages/balance/play.mjs moves <save.json> <loc>    where your units at <loc> can go this phase
//   node packages/balance/play.mjs act <save.json> '<json>'   apply one action (see `help`)
//   node packages/balance/play.mjs suggest <save.json>        what the bot would do now
//   node packages/balance/play.mjs bot <save.json> [phase|turn]  let the bot play the rest of this phase (default) or turn
import { readFileSync, writeFileSync } from "node:fs";
import {
  RULES, POWERS, CAPITALS, CAPITAL_NAMES, SEA_NAMES, apply, botAction, newGame, isSea, incomeOf, vpOf, powerTeam, pendingBattles, moveTargets, def,
} from "@game/engine";
import type { Action, GameState, PowerId } from "@game/engine";
import { applyVariant, type Variant } from "./variant";

interface Save { power: PowerId; variant?: string; state: GameState; news: string[] }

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
  let s = sv.state, n = 0;
  while (!s.winner && s.active !== sv.power && n++ < 20000) {
    s.log = [];
    s = step(s, botAction(s));
    for (const l of s.log) if (/takes|Loot|Liberation|capital|wins|destroyed|captur|retreat|levy|Winter|Lend/i.test(l)) sv.news.push(`[R${s.round} ${s.active}] ${l}`);
  }
  sv.state = s;
}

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
  const s = sv.state, p = sv.power, out: string[] = [];
  out.push(`Round ${s.round}/${s.toggles.turn_limit} · ${RULES.factions[s.active].name} to play · phase ${s.phase}${s.winner ? ` · WINNER ${s.winner}` : ""}`);
  out.push(`You are ${RULES.factions[p].name} (${powerTeam(p)}). Credits ${s.credits[p]}. VP Axis ${vpOf(s, "Axis")} / Allies ${vpOf(s, "Allies")} (win at ${s.toggles.victory_vp}).`);
  out.push("Income: " + POWERS.map((q) => `${q} ${incomeOf(s, q)} (${s.credits[q]} banked${s.owners[CAPITALS[q]] !== q ? ", CAPITAL LOST" : ""})`).join(" · "));
  if (s.tech[p]?.length) out.push(`Your breakthroughs: ${s.tech[p].join(", ")}`);
  const pend = pendingBattles(s); if (pend.length) out.push(`Battles to fight: ${pend.map(nm).join(", ")}`);
  if ((s as any).bought && Object.keys((s as any).bought).length) out.push(`Bought this turn (to deploy): ${JSON.stringify((s as any).bought)}`);
  out.push("", "Territories (owner, income) and every unit on the board, as owner:type ×n [ids for yours]:");
  const all = units(s, () => true);
  const locs = [...Object.keys(RULES.regions), ...RULES.seaZones];
  for (const loc of locs) {
    const here = all.get(loc);
    const reg = RULES.regions[loc];
    if (!here && (!reg || s.owners[loc] === "N")) continue;
    const label = reg ? `${nm(loc)} [${loc}] ${s.owners[loc]} ${reg.income}${reg.vp ? " VP" : ""}${(Object.values(CAPITALS) as string[]).includes(loc) ? " CAPITAL" : ""}` : `~${nm(loc)} [${loc}]`;
    const parts = here ? [...here].map(([t, ids]) => `${t}×${ids.length}${t.startsWith(p + ":") ? ` [${ids.join(",")}]` : ""}`) : [];
    out.push(`  ${label}: ${parts.join(" ") || "—"}`);
  }
  if (sv.news.length) { out.push("", "Since your last turn:"); out.push(...sv.news.slice(-40).map((x) => "  " + x)); }
  return out.join("\n");
}

function moves(sv: Save, loc: string) {
  const s = sv.state, out: string[] = [];
  for (const u of s.units.filter((x) => x.loc === loc && x.owner === sv.power)) {
    const t = moveTargets(s, u);
    out.push(`${u.id} ${u.type}${u.loadedOn ? " (aboard)" : ""} moves ${u.moves}: ${[...t.keys()].map((k) => `${k}(${t.get(k)!.cost})`).join(" ") || "none"}`);
  }
  return out.join("\n") || "none of your units there";
}

const HELP = `Actions (JSON), applied for your power in the phase shown by \`state\`:
  {"type":"research","attempts":1}                         research phase (5 credits each, 20% breakthrough); 0 to skip
  {"type":"buy","unit":"infantry","n":3}                   purchase; {"type":"unbuy",...} to take back; {"type":"buyFacility"}
  {"type":"move","unitIds":["u12","u13"],"to":"black_earth"}  combat_move (attacks) or noncombat (support moves);
      units land from a transport by moving to the coast; troops board by moving to a sea zone with your transport
  {"type":"fight","loc":"black_earth","mode":"all"}         combat: resolve a battle ("round" for one round)
  {"type":"retreat","loc":"black_earth","to":"volga"}       combat: attacker retreats
  {"type":"deploy","unit":"infantry","at":"muscovy"}        deploy bought units at a territory with an industrial facility (sea: add "sea":"<zone>")
  {"type":"endPhase"}                                       finish the current phase
Units: ${Object.entries(RULES.units).map(([k, u]) => `${k} ${u.cost}cr a${u.atk}/d${u.def_} m${u.move}`).join("; ")}. Dice are d10: a unit hits on a roll <= its number.`;

const [cmd, file, ...rest] = process.argv.slice(2);
try {
  if (cmd === "help" || !cmd) { console.log(HELP); process.exit(0); }
  if (cmd === "new") {
    const [power, seed, variant] = rest as [PowerId, string?, string?];
    if (!POWERS.includes(power)) throw new Error("power must be one of " + POWERS.join(","));
    if (variant) applyVariant(JSON.parse(readFileSync(variant, "utf8")) as Variant);
    const sv: Save = { power, variant, state: newGame(Number(seed ?? 1), { research: true }), news: [] };
    botsUntil(sv); save(file!, sv); console.log(state(sv)); process.exit(0);
  }
  const sv = load(file!);
  if (cmd === "state") console.log(state(sv));
  else if (cmd === "moves") console.log(moves(sv, rest[0]!));
  else if (cmd === "suggest") console.log(JSON.stringify(botAction(sv.state)));
  else if (cmd === "act" || cmd === "bot") {
    if (sv.state.active !== sv.power) throw new Error("not your turn");
    const before = sv.state.phase, round = sv.state.round;
    if (cmd === "act") {
      sv.state.log = [];
      sv.state = apply(sv.state, JSON.parse(rest[0]!) as Action);
      console.log(sv.state.log.join("\n") || "ok");
      if (sv.state.lastReport && (JSON.parse(rest[0]!) as Action).type === "fight") console.log(`Battle ${nm(sv.state.lastReport.loc)}: ${sv.state.lastReport.outcome}`);
    } else {
      const until = rest[0] ?? "phase";
      let n = 0;
      while (sv.state.active === sv.power && !sv.state.winner && n++ < 500 && (until === "turn" || sv.state.phase === before) && sv.state.round === round) {
        sv.state.log = [];
        const a = botAction(sv.state); sv.state = step(sv.state, a);
        console.log(`${a.type} ${JSON.stringify(a).slice(0, 140)}${sv.state.log.length ? " → " + sv.state.log.join(" | ").slice(0, 200) : ""}`);
      }
    }
    if (sv.state.active !== sv.power) { sv.news = []; botsUntil(sv); console.log(`\n--- bots played; your turn again (round ${sv.state.round}) ---`); }
    save(file!, sv);
    console.log(`\nphase now: ${sv.state.phase}, credits ${sv.state.credits[sv.power]}${sv.state.winner ? `, WINNER ${sv.state.winner}` : ""}`);
  } else throw new Error("unknown command " + cmd);
} catch (e) { console.error("ERROR: " + (e as Error).message); process.exit(1); }
