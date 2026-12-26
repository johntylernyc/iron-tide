# Japan notes (after round 12)
Strategy: 10 VP at the end of a round wins. After round 16 the side with MORE VP wins (tie goes to territory income). Axis 5 / Allies 9: the Allies win with ONE more VP, so India (and Interior/Coastal China, Indonesia) must hold every round. Realistic route: retake Egypt, take E US by the back door, then Caucasus/Moscow by R15-16.
R12 done: bought 7 inf + fighter (bank 0, no loot). India is now the main stack: 5 inf, 2 art, 2 tanks, 5 fighters, bomber. Interior China 3 inf. Manchuria 2 inf. New Zealand and Canada taken; Canada holds a tank + inf, next to E US (only 1 AA there at R12). BB, CA, empty transport u486 at pac_coast. Raided Urals (2 facility damage). Siberia, Hawaii and Iran are empty.
Red Sea: BB + CA as a block against US transports reaching India. 3 empty transports (u586, u587, u612) in the Bay of Bengal (chosen to be out of fighter range). u487 S. China Sea, u485 Tasman (empty).
Expect: UK 5 fighters / US 5 fighters hit the Red Sea ships or India; US tank + UK inf from Turkey enter Iran; W US 8 inf may retake Canada; US (68 bank) builds at home.
R13 plan:
- If E US is still only AA (or thin) and Canada holds: take E US with tank + inf (capital: VP, loot, halves US income). Set lossOrder so a ground unit dies last.
- Egypt: 3 transports load 6 ground at India from Bengal, sail Bengal -> Arabian -> Red Sea (needs the Red Sea clear or ours), land with 5 fighters + bomber + BB/CA bombardment. Fighters India -> Egypt is 3; they can land in East Africa (1 more) if still ours. Leave enough in India to hold.
- If enemies stand in Iran, kill them from India first.
- Rebuild India with up to 5 units, spend the bank.
Tool notes: load with "onto":"<ship id>"; a transport takes 2 inf, or 1 inf + 1 heavy, one landing territory per turn. lossOrder in the move action or {"type":"lossOrder","loc","order":[..]} BEFORE any combat begins. Default losses take all ground before aircraft. Transports that moved in attack moves can't move in support moves. A raiding bomber can still move in support moves. In zsh wrap the tool in a function, not a variable. Neutral airspace may be overflown (Siberia -> India is 3).
