# Opus analysis: batch 2 (0.4.2 setup, seeds 503–505) and batch 3 (s-struct-med, seeds 511–512)

Research was on, with one Sonnet agent per power and an Opus observer. The files are in the job scratch folders `play045/base2` and `play045/cand1`.

## 1. How the Axis won all five baseline games

| Seed | Result | How | Carried by |
|---|---|---|---|
| 501 | 9–5, turn limit | Interior China R12, India R13, Indonesia R14, the Caucasus via Iran R16 | Japan |
| 502 | 7–6, turn limit | Germany retook France and the Caucasus R13; Japan took India R15 | Germany |
| 503 | 8–6, turn limit | India R8, Iran R9, the Caucasus R10, Egypt R12, Moscow R14 (19 tanks by R15) | Japan, with 7 of 8 Axis VP |
| 504 | 10 VP, R16 | Interior China R2, Indonesia R6, India R9, Iran R11, the Caucasus R12–13, Levant R14, Egypt R15 | Japan 7, Germany 3 (home VPs) |
| 505 | 10 VP, R12 | Facility in Interior China R4, India R8, Iran and the Caucasus R9–10, Levant to Egypt R12 | Japan 7, Germany 3 |

**The common thread in 4 of 5 games:**
- Japan takes the free neutral VPs (Interior China, Indonesia).
- India falls (R8–9).
- **Iran (`iranian_plateau`) is the hinge.** From there Japan goes to the Caucasus, or through Levant to Egypt.
- Germany only holds its three home VPs.
- Japan's income reaches 49–57 by R12, against Russia's 3–13. Japan wins with part of its army, with 10–31 tanks idle at home.
- The Allies never attacked Germany, and Egypt sat on 1 infantry for 10+ rounds. Both are play effects.

## 2. s-struct-med: what changed

**511, Allies 9–5 (turn limit)**
- The bigger India garrison plus its facility made the UK dominant in Asia (41–45 income), which is too strong for "glue".
- Japan never took India. It traded Coastal China six times and lost 18 tanks on a 9% attack in R12.

**512, Axis 10 VP in R12**
- The UK's Asian army piled into Burma with nowhere to go.
- Japan built a facility in Manchuria in R3, giving it 5 tanks a turn on the mainland with no shipping.
- It took India in R10.
- It then opened a **second road west through Kazakhstan (`steppe_khanate`) and Iran**: the Caucasus fell to 30 tanks in R12.

**Did the edits work?**
- UK transports: no. They were unused, or only ferried units into the UK (a play problem).
- India garrison: it holds India, but the result is binary.
- US transport: partly. France fell to US landings, but US income stayed at 21.
- Ukraine +2: no visible effect.
- German Med group: idle in 511, and used once, for the Egypt landing in 512.

## 3. Containing Japan's road west (keep its identity)

Don't cut Japan's own start, or its China and Pacific targets. Make the roads west cost time instead:

| Id | Now | Edit | Why |
|---|---|---|---|
| `iranian_plateau` (neutral) | 2 inf | **4 inf** | The hinge in 4 of 5 Axis wins and in 512. With the neutral fee it costs Japan about a round and some tanks. |
| `steppe_khanate` (neutral) | 1 inf | **3 inf** | The second road (512 R11), linking Inland China to the Volga and the Urals. |
| `nile_delta` (UK) | 1 inf | 2 inf (optional) | Egypt was the 10th VP in 504 and 505. |

Avoid:
- adding neutral infantry to `inland_dynasty`, which is Japan's natural first grab;
- cutting Japan's tanks or transports;
- raising `caucasian_spine`, which still fell with 21 Russian infantry in it.

## 4. Next candidates

On the 0.4.2 setup the agents went 5–0 to the Axis, while the bots won 36% as the Axis. That gap is mostly the bots' play (#267). Don't tune to the agents alone.

**C1 "med-road":**
- g-med (Italy +2 inf +1 tank, a German transport and destroyer in `med_c`);
- Iran +2 inf, Kazakhstan +2 inf;
- India +2 inf.
- Expected bot result: about 50–52%.

**C2:** C1 plus 2 UK transports in `approaches`. Expected bot result: about 45–48%.

Run at least 4 agent games per candidate: 2 games can't tell 50% from 80%.

## 5. Rule problems

**Truly broken: none.**

**Sub stand-off: works as designed, with a narrow real gap.**
- `pendingBattles` skips units whose `from === loc`, so setup stand-offs stay quiet. `from` resets each turn.
- Any unit of the active power that moves in opens the battle, and then all of its units there fight. An attack-move landing on the enemy coast opens it too.
- The gap: with a friendly coast next door and nothing else of yours in reach, one sub can block reinforcement in support moves until you bring a unit in.
- This is not a balance lever. Explain it in the tool and the apps, and ask John whether an "engage here" order is wanted.

**Awkward but working:**
- Transport sequencing (no moving after unloading; load before sailing; one landing per turn; empty or foreign cargo, per ruling 6).
- One heavy unit plus one infantry per transport.
- Units that fought can't make support moves.
- The neutral fee needs 3 banked credits.
- Aircraft lost for lack of a landing, with no warning in the seat tool.

**Tool problems, not rules:**
- The seat tool's `undo` doesn't undo a transport move.
- The bot deploy puts new US transports in the Pacific.
- Odds show only after an attack is declared.
