export const meta = {
  name: 'agent-games-048',
  description: 'Five-seat Opus agent games of Iron Tide with a per-round observer',
  phases: [{ title: 'Play', detail: 'one Opus agent per power per turn', model: 'opus' }, { title: 'Observe', detail: 'per-round review' }],
}
const ROOT = args.root            // engine checkout to play from
const GAMES = args.games          // [{seed, dir, setup}]
const POWERS = [['J','Japan','Axis'],['B','United Kingdom','Allies'],['G','Germany','Axis'],['A','United States','Allies'],['R','Russia','Allies']]
const SEAT = { type: 'object', properties: { summary: { type: 'string' }, turnFinished: { type: 'boolean' }, gameOver: { type: 'boolean' } }, required: ['summary', 'turnFinished', 'gameOver'] }
const OBS = { type: 'object', properties: { round: { type: 'number' }, gameOver: { type: 'boolean' }, winner: { type: 'string' }, axisVp: { type: 'number' }, alliesVp: { type: 'number' }, note: { type: 'string' } }, required: ['round', 'gameOver', 'axisVp', 'alliesVp', 'note'] }

function seatPrompt(g, p, round) {
  const [P, name, side] = p
  const play = `node packages/balance/play.mjs`
  const save = `${g.dir}/save.json`
  return `You are playing ${name} (${P}, ${side}) in a five-player game of Iron Tide, an original WWII grand-strategy board game. Four other agents play the other powers. Play to win for the ${side}, as a strong human would. This is round ${round} of 16; you play exactly ONE turn (all six phases) and then stop.

Run every command from ${ROOT} (cd there first; do not edit any file in that checkout, and run no git commands).
Tool: \`${play} <command> ${save} ...\`. Run \`${play} help\` first if you need the action format.
- \`${play} state ${save}\` shows the board, whose turn it is, and news. If the game already has a WINNER, return gameOver=true at once. If the power to play is not ${name}, return turnFinished=true with summary "not my turn" and do nothing.
- \`map\`, \`moves\`, \`odds\` inspect; \`plan\` shows what the built-in bot would do this phase (advice only; beat it where you can).
- Act with \`${play} act ${save} '<json>' --as ${P}\`. Always pass --as ${P}. End each phase with {"type":"endPhase"} (research ends itself after a research action; send {"type":"research","attempts":0} to skip).
- \`${play} bot ${save} phase --as ${P}\` lets the bot do the current phase; \`bot ${save} turn --as ${P}\` finishes the whole turn. Use these only for routine work or if you are stuck.

Your memory between turns is the file ${g.dir}/notes-${P}.md. Read it first if it exists (your earlier plans), and before you finish, rewrite it: your strategy, what you expect from enemies and allies, and what to do next turn. You may read ${g.dir}/observer.md (public round reviews). Do NOT read other powers' notes files.

Traps: aircraft must land on friendly ground or a carrier before support moves end (land captured this turn is not safe). Units that moved in attack moves or fought can't move in support moves. Attacking a neutral costs 3 credits. \`undo\` does not work: check \`moves\` and \`odds\` before acting. An illegal action returns an error; read it and adjust.

Be efficient: aim to finish the turn in about 30 tool calls. Think about purchases and the main attacks; don't deliberate over trivial moves. Before returning, run \`state\` once more: if it is still ${name}'s turn, finish it with \`bot ${save} turn --as ${P}\`.

Return: summary (3-6 lines: purchases, attacks and results, where you differed from the bot's plan and why, anything about the setup or rules that felt unfair or broken), turnFinished, gameOver.`
}

async function playGame(g) {
  let last = null
  for (let round = 1; round <= 16; round++) {
    const sums = []
    let over = false
    for (const p of POWERS) {
      const r = await agent(seatPrompt(g, p, round), { label: `g${g.seed} R${round} ${p[0]}`, phase: 'Play', model: 'opus', schema: SEAT })
      sums.push(`${p[1]}: ${r ? r.summary : '(agent failed; turn may be unfinished)'}`)
      if (r && r.gameOver) { over = true; break }
    }
    const o = await agent(`You are the observer of a five-agent game of Iron Tide (seed ${g.seed}, setup: ${g.setup}), used for balance work. Round ${round} of 16 was just played. From ${ROOT} run \`node packages/balance/play.mjs state ${g.dir}/save.json\` (read-only; do not act, except: if the state shows a power stuck mid-turn in round ${round} or earlier, finish it with \`node packages/balance/play.mjs bot ${g.dir}/save.json turn --as <P>\` and say so).

The players reported:
${sums.join('\n')}

Append a section "## Round ${round}" to ${g.dir}/observer.md (create it with a title line naming the seed and setup if missing) with: VP and each power's income; how each power is tracking (Japan aggressive, US slow ramp, UK the glue, Germany strong early then wearing down, Russia holding and fun to play); what decided the round; player mistakes (skill effects) versus setup or map problems (structural effects); anything a player flagged as unfair or broken; where a player beat the bot's plan and how (a bot-improvement candidate, as a concrete decision rule). Keep it under 25 lines. If the game is over, add "## Result" with winner, reason, round and a 5-line account of how it was won.

Return round, gameOver, winner (if over), axisVp, alliesVp, and a two-line note.`, { label: `g${g.seed} R${round} observer`, phase: 'Observe', effort: 'low', schema: OBS })
    last = o
    log(`seed ${g.seed} round ${round}: Axis ${o ? o.axisVp : '?'} / Allies ${o ? o.alliesVp : '?'}${o && o.gameOver ? ' · over: ' + o.winner : ''}`)
    if (over || (o && o.gameOver)) break
  }
  return { seed: g.seed, setup: g.setup, last }
}

const results = await parallel(GAMES.map(g => () => playGame(g)))
return results
