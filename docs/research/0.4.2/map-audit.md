# Iron Tide map vs ruleset adjacency audit

Snapshot: worktree `research-042-balance` at e6476e6; `ironTide.json`, `world.json` and `seazones.json` are identical to `main` (3f72420).
Read-only audit. Scripts and images are in this folder.

## Where the geometry lives

- **Land regions:** `apps/web/src/data/world.json`, `regions[id].d`: one SVG path per region (M/L/Z only, Miller projection, 2000 x 990 map units, seam in the Bering Strait). Each region is all its polygons dissolved into a single multi-ring path. There are no internal borders, so Iceland, Norway, Sweden and Finland are one path. `world.land` holds the unassigned land, drawn as "wild". `lx/ly/size` is the label anchor. `build-map.mjs` builds the file from Natural Earth 50m `admin_0` plus `admin_1`. The `A0` table maps countries to regions, `BBOX` drops overseas polygons, then topojson simplifies and merges.
- **Sea zones:** `apps/web/src/data/seazones.json`, `zones[id]` (water-only SVG path) and `anchors[id]`. `build-sea.mjs` builds it by rasterising land at 0.5 px per unit, labelling water by over-water distance from the anchors in `seaanchors.json` (with `seatune.json` tweaks), extending each zone 5 px under the coast, then contouring and clipping at the seam (`seam.mjs`). `seaanchors.json` also holds the display names.
- **Rendering (web):** `apps/web/src/MapView.tsx` `BaseLayer` draws the ocean, then the zone fills, then each zone's edge. The edge is a dashed stroke of the zone outline minus the seam cut (`geo.ts buildSeaCells`, `seamFreeEdges`). Land and the region fills are painted on top. You only see a zone, and its dashed boundary, where it lies over water, so the shoreline is the land-sea boundary. Wild land is drawn at 0.85 opacity.
- **Rules graph from the map:** `build-sea.mjs` also writes `sea_links` and every region's `coast` into `/tmp/seagraph.json`, and `apply-sea-graph.py` copies them into `ironTide.json` and `rules/ruleset-v0.json`. `seaextras.json` adds `straits` and `coastAdd` by hand. Regions with `coast: []` are skipped as "inland by design". `audit-adjacency.mjs` is an older land-border audit.
- **iOS:** `apps/ios/scripts/build-assets.mjs` (`pnpm ios:assets`) turns `world.json`, `seazones.json` and the ruleset into `apps/ios/IronTide/Resources/Generated/map.json` (triangulated rings) plus `engine.js` and `env/env_biomes.json`. **Android** (branch `android/4-app`) generates the same `generated/map.json` at build time with `apps/android/scripts/build-assets.mjs`. It commits no output and has no region ids hard-coded.
- **Battle bearings:** `apps/web/src/data/bearings.json` comes from `build-bearings.mjs`, using region centres and the `coast` list.

## Method

`raster.mjs` rasterises every region path, the wild land and every sea-zone path at 3 px per map unit, using nonzero fill, wrapping east-west, in the same draw order as MapView. A pixel is *visible water of zone Z* when no land covers it and zone Z is painted there. `audit.mjs` counts:
- **land-sea:** the coastal pixels of region R that are 8-adjacent to visible water of Z. The count, divided by 3, is the shared shore in map units. "Near" means within 2 map units.
- **sea-sea:** 4-adjacent visible-water pixels with different zones, plus a 2-unit "near" pass to catch the small unlabelled holes the contouring leaves at three- and four-zone junctions.
- **land-land:** 4-adjacent pixels of two different regions, plus a 3-unit pass across water for straits.

`compare.mjs` diffs these counts against `coast`, `sea_links`, `canals`, `land_links` and `impassable`. `mindist.mjs` measures the gap for pairs with no contact. `orphans.mjs` finds water that no zone covers. `render.mjs` draws crops to `png/` with headless Chromium: the highlighted pair is orange for land and blue for sea, other zones are pastel, unassigned land is grey and uncovered water is black. I checked the top findings in those crops (A01-A15, C01-C03, D01-D03, F01-F08, G01-G02).

**Root cause of most land-sea gaps:** `build-sea.mjs` keeps a zone in `coast` only when it holds the region's largest contact, or at least 10% of the region's total shore *and* at least 40 raster samples. Large regions therefore lose real secondary coasts. Canada's 128-unit Pacific shore is about 2% of its 6,000-unit coastline. An absolute threshold, such as 8 map units of shore, would catch them all.

## Top defects (checked in the crops)

| # | Pair | Evidence | Assessment |
|---|---|---|---|
| 1 | Moscow / Barents & Kara | 769 units of shore: Kola, the White Sea, Arkhangelsk, Nenets, Novaya Zemlya and Franz Josef Land (crop A01). | `muscovy` is `coast: []`, "inland by design". It is the largest visual contradiction on the map. Either add `arctic` (which changes how exposed Moscow is) or move the Arctic oblasts into another region. |
| 2 | Canada / Pacific Coast | 128 units: British Columbia and Vancouver Island lie in `pac_coast` (A02). | Real. Add `pac_coast` to `maple_reach`. |
| 3 | Central United States / Caribbean Sea | 81 units: Texas and Louisiana on the Gulf of Mexico (A03). The admin-1 split at 91°W puts them in `great_basin`. | Inland by design, but it plainly has a coast. Add the coast, or move TX/LA into `atl_seaboard`. |
| 4 | Indonesia / Arafura Sea | 43 units: Tanimbar, Aru, Kai and Timor's south shore (A04). | Real. |
| 5 | Argentina / Peru Current | 38 units: northern Chile, Arica to Antofagasta (A05). | Real. |
| 6 | Brazil / Gulf of Panama | 37 units: Colombia's Pacific coast (A06). | Real. |
| 7 | Russian Far East / Japan Trench | 32 units: the Kuril Islands sit in `jp_east` (A07). In 1942 the Kurils were Japanese. | Real visually. |
| 8 | Moscow / Baltic | 28 units: Leningrad at the head of the Gulf of Finland (A08b). | Same "inland" choice as #1. |
| 9 | Japan / Yellow Sea | 22 units: west Kyushu and Tsushima. | Real. |
| 10 | Mexico / Pacific Coast | 18 units: north Baja California. | Real. |
| 11 | Alaska / Canadian Arctic | 18 units: the North Slope east of Point Barrow (A11). | Real. |
| 12 | East Africa / Arabian Sea | 13 units: Somaliland's Gulf of Aden shore. | Real. |
| 13 | Mexico / Gulf of Panama | 13 units: the Chiapas coast. | Real, small. |
| 14 | Philippines / East China Sea | 11 units: north Luzon and the Batanes. | Real, small. |
| 15 | East Africa / Sahara (land) | 89-unit shared border: Sudan with Libya and Chad (C01). Not in `land_links` and not in `impassable`. | The refusal says "No border between", which contradicts the map. Link it, or add an impassable entry ("Libyan Desert"). |
| 16 | Interior China / Thailand (land) | 18 units: Yunnan and Laos (C02). | Real, missing. |
| 17 | Danube Basin / France (land) | 10 units: Switzerland and Austria (C03). | Real, missing. |

Smaller items: Solomons / Carolines 7, Australia / Java Sea 7, Australia / E. Indian 7 (the NW Cape junction), Indonesia / South China Sea 6, New Zealand / Fiji 6, Levant / Arabian Sea 3 (Basra), Levant / Red Sea 2 (Aqaba), Interior China / Iran 5 (Wakhan), Interior China / Siberia 3 (Altai). France / C. Med and India / Central Indian are tolerance artifacts: they only come within 2 units and never touch.

**Sea-sea:** every zone contact on the map is in `sea_links`. Canadian Arctic / Hudson Bay is the only near-miss, at a 4.7-unit corner gap. The reverse fails: 15 `sea_links` have no visible contact.
- **Corner touches,** under about 1 unit and probably fine: Okhotsk / NW Pacific (1.1), East China / Japan Sea (0.7, Tsushima), Azores / Tropical Atlantic, Samoa / Wake.
- **Real gaps,** where other zones lie between, all added through `seaextras.json` "straits":
  - Canadian Arctic / Norwegian, 73 units (Greenland and the map top)
  - Peru Current / Southern Pacific, 61
  - Central Indian / Java Sea, 40
  - Eastern Pacific / N. Pacific Gyre, 39
  - Philippine Sea / NW Pacific, 37
  - Grand Banks / Azores, 22
  - Central Pacific / Carolines, 11
  - Japan Trench / North Pacific, 8
  - Carolines / Samoa, 8
  - Sargasso / Cape Verde, 7
  - Black Sea / E. Med, 2.5 (Marmara is uncovered; intended)

  A ship can move between these zones although on the map they do not touch. These were likely real contacts before a re-tune of `seatune.json`, which is now `{}`.

**Coast with no contact:** United Kingdom / North Atlantic, a 5.7-unit gap. It is a hand-written `coastAdd`. Marianas / Marianas is 3 units, a speck.

## Scandinavia (`northlands`)

- **Shape:** one dissolved multi-ring path in `world.json` built from NE `Norway`, `Sweden`, `Finland` and `Iceland`, with `BBOX [-25,54,33,72]`. The box drops Svalbard but **keeps Jan Mayen**, a speck in the Norwegian Sea. **Denmark is not in Scandinavia.** It is in `rhineland` (Germany), so a landing in Denmark attacks Germany itself. Greenland, the Faroes, Svalbard and Åland are unassigned wild land. **There is no Finland region**; Finland is inside Scandinavia.
- **Each part's contacts** (`scandi.mjs` → `scandinavia.json`, in map units):
  - Norway: Norwegian 421, North Sea 175, Barents & Kara 51. Land: Sweden 183, Finland 91, Moscow 20 (Finnmark and Kola).
  - Sweden: Baltic 223, North Sea 38 (Skagerrak and Kattegat). Land: Norway, Finland 58.
  - Finland: Baltic 130 only; NE has no Petsamo. Land: Moscow 144, Norway, Sweden.
  - Iceland: Irminger 250, Norwegian 16.
  - Denmark (in Germany): North Sea 139, Baltic 82.

  The ruleset's `irminger` entry for Scandinavia comes from Iceland alone. Mainland Scandinavia never touches the Irminger Sea.


### Proposed split

This keeps German income at 3 and German setup at 2 infantry and 1 artillery.

| id | name | owner | income | setup | coast | land links |
|---|---|---|---|---|---|---|
| `northlands` (kept) | Norway & Sweden (or keep "Scandinavia") | G | 2 | infantry 1, artillery 1 | arctic, norwegian, n_sea, baltic | muscovy, finland |
| `finland` | Finland | G (stands in for the Axis co-belligerent) | 1 | infantry 1 | baltic | muscovy, northlands |
| `iceland` | Iceland | B (occupied May 1940; US garrison from July 1941) | 0 | none (optionally 1 B infantry) | irminger, norwegian | none |

- **Unit ids:** put `finland` straight after `northlands` in `setup_land` and `iceland` anywhere. German units are still created as inf, art, inf in the same slots, so every later unit id is unchanged.
- **Region-count tests:** these may need updating.
- **History:** Denmark stays in Germany (occupied April 1940). Sweden was neutral, but a neutral Sweden would cut German income, so it stays with Norway.

**Files a split touches:**
- `build-map.mjs` (`A0`, `BBOX`, plus a Jan Mayen decision), then `world.json`. Regenerating from NE master may move other regions slightly. A surgical alternative is to split the existing path's rings by country.
- `audit-exclaves.mjs` and `audit-adjacency.mjs` (they copy `A0`).
- `build-sea.mjs`, then `seazones.json` and the `coast` and `sea_links` lists, via `apply-sea-graph.py`. It needs Chromium (the `PW` env var) and rewrites every region's coast. `seaextras.json` `coastAdd.northlands`.
- `ironTide.json` (regions, `land_links`, `setup_land`) and its copy `rules/ruleset-v0.json`.
- `packages/design/biomes.json` (taiga entries), then `pnpm ios:assets`, which regenerates `Generated/map.json`, `engine.js` and `env_biomes.json`. Commit those.
- `build-bearings.mjs`, then `bearings.json`.
- `packages/engine/src/index.test.ts` (lines 1184-1189 and 1316) plus new tests: an Iceland landing doesn't take Norway, and Finland borders Moscow.
- `packages/balance/variants/axis-less.json`. It already subtracts 3 infantry and 1 tank from a region holding 2 infantry and 0 tanks.
- Re-record `packages/scenarios/scenarios/bot-war-*.json` with `record.mjs`. Bot moves into `northlands` change, so the replays diverge.
- Run the balance check: `node packages/balance/cli.mjs run`.
- Raise `MIN_CLIENT_VERSION` in `packages/engine/src/version.ts`, because saved online games hold the old region set.
- Android needs no committed change: its assets are generated at build time and the code names no regions.

## Full lists

Lengths are in map units (the map is 2000 x 990; 1 unit is about 20 km at the equator). "Where" gives map x,y of the main contact stretches and their length.

### 1. Land-sea contacts on the map that are missing from `coast`

| Region | Sea zone | Shared shore | Flag | Where |
|---|---|---|---|---|
| Moscow (`muscovy`) | Barents & Kara (`arctic`) | 769.33 |  | (1258,18) 77.7; (1201,27) 60; (1242,109) 51.3; (1313,75) 40.3 |
| Canada (`maple_reach`) | Pacific Coast (`pac_coast`) | 128.33 |  | (230,309) 51; (244,314) 40; (225,295) 31.3; (252,327) 6 |
| Central United States (`great_basin`) | Caribbean Sea (`caribbean_sea`) | 80.67 |  | (437,447) 39.7; (417,450) 20; (402,457) 18; (398,472) 3 |
| Indonesia (`spice_archipelago`) | Arafura Sea (`arafura`) | 42.67 |  | (1687,652) 17; (1643,670) 13.3; (1670,661) 10; (1630,677) 2.3 |
| Argentina (`southern_cone`) | Peru Current (`peru`) | 38.33 |  | (549,739) 15.3; (548,724) 15; (548,754) 8 |
| Brazil (`verdant_basin`) | Gulf of Panama (`pan_pac`) | 36.67 |  | (509,596) 16.3; (506,581) 14.7; (502,609) 5.7 |
| Russian Far East (`kamchatka`) | Japan Trench (`jp_east`) | 32.33 |  | (1771,348) 20; (1757,354) 12.3 |
| Moscow (`muscovy`) | Baltic (`baltic`) | 28.33 |  | (1096,235) 28.3 |
| Japan (`rising_isles`) | Yellow Sea (`yellow_sea`) | 21.67 |  | (1672,420) 20.3; (1659,429) 1.3 |
| Mexico (`sierra_madre`) | Pacific Coast (`pac_coast`) | 18.33 |  | (288,434) 13.7; (295,447) 4.7 |
| Alaska (`northern_cape`) | Canadian Arctic (`arctic_w`) | 17.67 |  | (142,149) 17.7 |
| Mexico (`sierra_madre`) | Gulf of Panama (`pan_pac`) | 13.33 |  | (414,530) 12.7; (426,539) 0.7 |
| East Africa (`rift_highlands`) | Arabian Sea (`arabian`) | 13.33 |  | (1221,555) 13.3 |
| Philippines (`luzon`) | East China Sea (`e_china`) | 10.67 |  | (1618,518) 10.7 |
| Solomons (`solomons`) | Carolines (`carolines`) | 7.33 | small | (1808,658) 7.3 |
| Australia (`southern_continent`) | Java Sea (`java_sea`) | 7 | small | (1617,724) 7 |
| Australia (`southern_continent`) | E. Indian Ocean (`indian_e`) | 6.67 | small | (1613,730) 6.7 |
| Indonesia (`spice_archipelago`) | South China Sea (`s_china`) | 6 | small | (1540,598) 6 |
| New Zealand (`long_white`) | Fiji (`s_pac_w`) | 5.67 | small | (1930,841) 5.7 |
| Levant (`levant`) | Arabian Sea (`arabian`) | 3 | tiny | (1205,449) 3 |
| Levant (`levant`) | Red Sea (`red_sea`) | 2 | tiny | (1133,452) 2 |
| France (`gaulmark`) | C. Mediterranean (`med_c`) | 0 (within 2 units: 5.67) | near only, tolerance artifact |  |
| India (`raj`) | Central Indian (`indian_c`) | 0 (within 2 units: 2) | near only, tolerance artifact |  |

### 2. `coast` entries with no visual contact

| Region | Sea zone | Gap / note |
|---|---|---|
| United Kingdom (`brit_isles`) | North Atlantic (`ne_atl`) | no pixel contact; nearest gap 5.7 units |

Also weak: Marianas (`marianas`) / Marianas (`marianas_sea`) touches for only 3 units (the islands are a few specks).

### 3a. Sea-sea contacts on the map that are missing from `sea_links`

| Zone A | Zone B | Contact | Note |
|---|---|---|---|
| Canadian Arctic (`arctic_w`) | Hudson Bay (`hudson`) | 0 (within 2 units: 4.67) | corner gap only |

### 3b. `sea_links` (and canals) with no visual contact

| Zone A | Zone B | Within 2 units | Note |
|---|---|---|---|
| Sea of Okhotsk (`okhotsk`) | NW Pacific (`pac_n4`) | 9.33 | |
| Azores (`azores`) | Tropical Atlantic (`trop_w`) | 7 | |
| East China Sea (`e_china`) | Sea of Japan (`japan_sea`) | 6.33 | |
| Samoa (`s_pac_c`) | Wake (`wake`) | 3.33 | |
| Canadian Arctic (`arctic_w`) | Norwegian Sea (`norwegian`) | 0 | |
| Azores (`azores`) | Grand Banks (`grand_banks`) | 0 | |
| Sargasso Sea (`sargasso`) | Cape Verde (`trop_e`) | 0 | |
| Black Sea (`black`) | E. Mediterranean (`med_e`) | 0 | |
| Central Indian (`indian_c`) | Java Sea (`java_sea`) | 0 | |
| Japan Trench (`jp_east`) | North Pacific (`n_pac`) | 0 | |
| Philippine Sea (`nw_pac`) | NW Pacific (`pac_n4`) | 0 | |
| Eastern Pacific (`e_pac`) | North Pacific Gyre (`pac_n2`) | 0 | |
| Central Pacific (`c_pac`) | Carolines (`carolines`) | 0 | |
| Carolines (`carolines`) | Samoa (`s_pac_c`) | 0 | |
| Peru Current (`peru`) | Southern Pacific (`s_pac_s`) | 0 | |
| Panama Canal (canal) |  |  | |
| Suez Canal (canal) |  |  | |

### 4a. Land borders on the map that are missing from `land_links`

| Region A | Region B | Shared border | impassable? | Where |
|---|---|---|---|---|
| Interior China (`inland_dynasty`) | India (`raj`) | 238.33 | Himalaya | (1472,453) 41.7; (1438,460) 31.3; (1392,447) 27.7; (1457,458) 23.3 |
| East Africa (`rift_highlands`) | Sahara (`sahara`) | 89.33 | no | (1063,539) 25; (1072,526) 21; (1077,497) 19.7; (1072,511) 15 |
| Interior China (`inland_dynasty`) | Thailand (`siamese_plain`) | 18 | no | (1504,494) 18 |
| Danube Basin (`danube`) | France (`gaulmark`) | 10.33 | no | (991,335) 10.3 |
| Interior China (`inland_dynasty`) | Iran (`iranian_plateau`) | 5.33 | no | (1353,404) 5.3 |
| Interior China (`inland_dynasty`) | Siberia (`siberian_waste`) | 3.33 | no | (1425,324) 3.3 |

### 4b. `land_links` with no shared border

| Region A | Region B | Note |
|---|---|---|
| Mongolia (`gobi_khanate`) | Kazakhstan (`steppe_khanate`) | gap 3.2 units; listed in impassable (Altai), so the link only exists to give the refusal reason |

### 4c. Land regions within 3 units across water (straits, not land links; for information)

| Region A | Region B | Coast within 3 units |
|---|---|---|
| Arabia (`arabian_sands`) | Egypt (`nile_delta`) | 18.67 |
| Caribbean (`sugar_isles`) | Brazil (`verdant_basin`) | 16.33 |
| Scandinavia (`northlands`) | Germany (`rhineland`) | 12.33 |
| Maghreb (`atlas_coast`) | Iberia (`iberian_mesa`) | 9.67 |
| Arabia (`arabian_sands`) | East Africa (`rift_highlands`) | 6.33 |
| Indonesia (`spice_archipelago`) | Malaya (`straits`) | 5.67 |
| Russian Far East (`kamchatka`) | Japan (`rising_isles`) | 4.33 |
| Arabia (`arabian_sands`) | Iran (`iranian_plateau`) | 1.67 |
| New Guinea (`highland_isle`) | Solomons (`solomons`) | 0.67 |

### 5. Visible water that no sea zone covers (blobs over 15 square units)

From `orphans.mjs`: Caspian Sea (1589 sq units; Kazakhstan, Caucasus, Iran, Volga), Sea of Azov (147; Ukraine, Caucasus), channels of the Canadian Arctic archipelago (78, 60, 21, 15), Gulf of Ob (62; Urals), Salish Sea / Puget Sound (37; Canada, Western US), Sea of Marmara (27; Turkey), Strait of Magellan (16; Argentina). These read as water but are not part of any zone.

### Raw measured coast per region (all zones in contact)

| Region | Zones (shared shore, map units); **bold** = in `coast` |
|---|---|
| Eastern United States (`atl_seaboard`) | **Western Atlantic 246.67**, **Caribbean Sea 81** |
| Central United States (`great_basin`) | Caribbean Sea 80.67 |
| Western United States (`pacific_slope`) | **Pacific Coast 152** |
| Alaska (`northern_cape`) | **Bering Sea 540**, **Gulf of Alaska 506.67**, **Aleutians 40.33**, Canadian Arctic 17.67 |
| Hawaii (`sunward_isles`) | **Hawaii 38.33** |
| Caribbean (`sugar_isles`) | **Caribbean Sea 277.67**, **Lesser Antilles 42.67** |
| Central America (`isthmus`) | **Gulf of Panama 119**, **Caribbean Sea 109.67** |
| Philippines (`luzon`) | **South China Sea 208.67**, **Celebes Sea 142.67**, **Philippine Sea 60.67**, East China Sea 10.67 |
| United Kingdom (`brit_isles`) | **W. Approaches 226**, **North Sea 180** |
| Canada (`maple_reach`) | **Canadian Arctic 3681**, **Hudson Bay 934**, **Labrador Sea 569.33**, **Grand Banks 461.67**, Pacific Coast 128.33, **Gulf of Alaska 91.67**, **Western Atlantic 57.67** |
| Egypt (`nile_delta`) | **Red Sea 69**, **E. Mediterranean 57** |
| East Africa (`rift_highlands`) | **Red Sea 110**, **Somali Sea 89**, **Mozambique 55.33**, Arabian Sea 13.33 |
| South Africa (`cape_colony`) | **Mozambique 139.67**, **Southern Ocean 95**, **Angola Basin 76.67** |
| West Africa (`guinea_coast`) | **Windward Coast 116.33**, **Gulf of Guinea 72.33**, **Cape Verde 10** |
| Madagascar (`tamarind`) | **Mozambique 137.33**, **W. Indian Ocean 61.67** |
| India (`raj`) | **Bay of Bengal 238.67**, **Arabian Sea 166.33** |
| Burma (`irrawaddy`) | **Bay of Bengal 101.67** |
| Malaya (`straits`) | **Java Sea 34**, **South China Sea 17**, **Bay of Bengal 14** |
| Australia (`southern_continent`) | **Arafura Sea 267.33**, **Aust. Bight 260.33**, **W. Australia 148.33**, **Tasman Sea 136.67**, **Coral Sea 115.33**, Java Sea 7, E. Indian Ocean 6.67 |
| New Zealand (`long_white`) | **Tasman Sea 264.33**, Fiji 5.67 |
| Germany (`rhineland`) | **North Sea 149.33**, **Baltic 59.33** |
| France (`gaulmark`) | **W. Approaches 94**, **W. Mediterranean 50**, **North Sea 14.67** |
| Poland (`vistula`) | **Baltic 51.33** |
| Danube Basin (`danube`) | **C. Mediterranean 42.33**, **Black Sea 26.33** |
| Italy (`boot`) | **C. Mediterranean 233.67**, **E. Mediterranean 149**, **W. Mediterranean 48.67** |
| Scandinavia (`northlands`) | **Norwegian Sea 302.33**, **Baltic 261.33**, **Irminger Sea 178.67**, **North Sea 156**, **Barents & Kara 38.67** |
| Moscow (`muscovy`) | Barents & Kara 769.33, Baltic 28.33 |
| Baltic States (`baltic_coast`) | **Baltic 101.67** |
| Ukraine (`black_earth`) | **Black Sea 81** |
| Volga (`volga`) | (none) |
| Urals (`ural_belt`) | **Barents & Kara 623.33** |
| Caucasus (`caucasian_spine`) | **Black Sea 49.67** |
| Siberia (`siberian_waste`) | **East Siberian Sea 396.67**, **Barents & Kara 326** |
| Russian Far East (`kamchatka`) | **East Siberian Sea 729**, **Sea of Okhotsk 567.33**, **Bering Sea 372.67**, **North Pacific 156**, **Sea of Japan 116.67**, Japan Trench 32.33 |
| Japan (`rising_isles`) | **Sea of Japan 160**, **East China Sea 131**, **Japan Trench 125**, Yellow Sea 21.67 |
| Korea (`hermit_peninsula`) | **Yellow Sea 87**, **Sea of Japan 47.67** |
| Manchuria (`manchu_steppe`) | **Yellow Sea 48.67** |
| Coastal China (`treaty_coast`) | **Yellow Sea 117.67**, **South China Sea 98.33**, **East China Sea 74** |
| Taiwan (`formosa`) | **East China Sea 40.33** |
| Marianas (`marianas`) | **Marianas 3** |
| Mexico (`sierra_madre`) | **Mexican Pacific 277.33**, **Caribbean Sea 125.67**, Pacific Coast 18.33, Gulf of Panama 13.33 |
| Brazil (`verdant_basin`) | **Tropical Atlantic 170**, **NE Brazil 134.67**, **Lesser Antilles 113.67**, **Caribbean Sea 105.67**, **River Plate 88.33**, **Brazil Current 82**, Gulf of Panama 36.67 |
| Andes (`condor_range`) | **Peru Current 91.33**, **Gulf of Panama 64** |
| Argentina (`southern_cone`) | **Chile Basin 552.33**, **River Plate 391.33**, Peru Current 38.33 |
| Iberia (`iberian_mesa`) | **W. Mediterranean 78.33**, **W. Approaches 78**, **Central Atlantic 28.33** |
| Maghreb (`atlas_coast`) | **Central Atlantic 104**, **W. Mediterranean 88.33**, **C. Mediterranean 38.67** |
| Sahara (`sahara`) | **C. Mediterranean 64.67**, **E. Mediterranean 24**, **Cape Verde 23**, **Central Atlantic 10.33** |
| Congo (`congo_basin`) | **Gulf of Guinea 112**, **Angola Basin 41.33** |
| Turkey (`anatolian_plateau`) | **E. Mediterranean 117**, **Black Sea 100.33** |
| Levant (`levant`) | **E. Mediterranean 28.67**, Arabian Sea 3, Red Sea 2 |
| Arabia (`arabian_sands`) | **Arabian Sea 211.33**, **Red Sea 130.33** |
| Iran (`iranian_plateau`) | **Arabian Sea 90.67** |
| Kazakhstan (`steppe_khanate`) | (none) |
| Mongolia (`gobi_khanate`) | (none) |
| Interior China (`inland_dynasty`) | (none) |
| Thailand (`siamese_plain`) | **South China Sea 83.67**, **Bay of Bengal 23.67** |
| Indochina (`mekong_delta`) | **South China Sea 112.33** |
| Indonesia (`spice_archipelago`) | **Celebes Sea 426**, **Java Sea 329.67**, **E. Indian Ocean 103**, **Bay of Bengal 85.67**, Arafura Sea 42.67, South China Sea 6 |
| Borneo (`borneo`) | **Java Sea 100.67**, **South China Sea 58.67**, **Celebes Sea 57.67** |
| New Guinea (`highland_isle`) | **Celebes Sea 149**, **Carolines 128.67**, **Arafura Sea 124.67**, **Coral Sea 106.67** |
| Solomons (`solomons`) | **Fiji 86.33**, **Coral Sea 68.33**, **Samoa 27**, Carolines 7.33 |
