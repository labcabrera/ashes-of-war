# Hand-written values for approval

Status: **approved by the project owner on 2026-12-22**, as a draft to be adjusted after playtesting. Each row copies existing entries;
"mix" means no single entry fits and the values come from several, all named. Costs, hit points, movement, target size
and armour of vehicles are calculated and are not listed. Off-road speeds are facts, not game values: they will be
sourced with each vehicle.

"Calculated" penetration needs a sourced table. If none is found for a gun, its value will be asked for, not guessed.

## Common values

- Resilience 3 and morale 4 everywhere. Recover 3 for Germany, 4 for the Soviet Union and the United States.
- Infantry: 3 hit points. Towed weapons: 8 hit points, casualties threshold 3, no tactical movement.
- Movement is written road, cross-country, rough. Foot A is 8,6,3 / 16,12,6 / 25,19,9 (Grenadier squad); Foot B is
  10,8,4 / 20,15,8 / 30,23,11 (Panzergrenadier and Soviet rifle squads).
- Towed light is 10,8,4 / 15,12,6 (leIG 18, ZiS-3); Towed medium is 8,6,3 / 12,9,5 (PaK 40, leFH 18); Towed very light is
  12,10,5 / 18,14,7 (45 mm M1937). They are cruise and dash.

## New weapons (24)

| Weapon | Type | Profiles (shots, ballistic, range, penetration, suppression, characteristics) | Copied from |
| --- | --- | --- | --- |
| 5 cm KwK 38 L/42 | hard | APCBC 2, +2, 50/10/-1, calculated | `german-kwk-39` |
| 10.5 cm StuH 42 | artillery | HE 1, +3, 50/25/-2, 4, -4, area-12, indirect | `german-lefh-18` |
| 2 cm FlaK 38 | hard | AP 4, +1, 30/15/-1, 3 · AA 4, +3, 20/15/-1, 2, anti-aircraft | mix: AP of `german-kwk-38`; AA of `german-2cm-flakvierling-38` with 4 shots instead of 8 |
| 3.7 cm PaK 36 | hard | AP 2, +1, 40/20/-1, calculated · HE 2, +1, 40/20/-1, 0, -1 | `german-kwk-38t` |
| 5 cm PaK 38 | hard | APCBC 2, +2, 50/10/-1, calculated | `german-kwk-39` |
| 8 cm Granatwerfer 34 | artillery | HE 2, +2, 35/18/-2, 3, -3, area-8, indirect | mix: shots of `german-5cm-granatwerfer-36`, range of `german-nebelwerfer-41`, effect of `german-leig-18` |
| 76.2 mm ZiS-5 | hard | APCBC 1, +2, 50/10/-1, 9 · HE 1, +2, 50/10/-1, 0, -2, area-3 | `soviet-union-f-34-76-2` |
| 45 mm 20-K | hard | APCBC 1, +2, 35/10/-1, 5 · HE 1, +2, 35/10/-1, 0, -1, area-2 | `soviet-union-45mm-m1937` |
| 20 mm TNSh | hard | AP 3, +1, 30/15/-1, 3 · HE 3, +1, 30/15/-1, 0, -1 | `german-kwk-30-l55` |
| 122 mm A-19S | hard | APCBC 1, +2, 50/20/-1, 18 | `soviet-union-d-25t` |
| 132 mm M-13 | artillery | Salvo 16, +2, 35/18/-2, 3, -3, area-8, indirect, limited-ammunition-16 | `german-panzerwerfer-42`, with one shot for each of its 16 rockets |
| 37 mm 61-K | hard | AP 5, +1, 25/12/-1, 6 · AA 5, +2, 25/20/-1, 2, anti-aircraft | `german-37mm-flak-43` |
| PTRD-41 | hard | AP 1, +2, 35/10/-1, 3 | mix: `soviet-union-45mm-m1937` with the penetration of `german-kwk-30-l55` |
| 82 mm mortar | artillery | Same as the 8 cm Granatwerfer 34 | same mix |
| DT | soft | Support 4, 0, 25/15/-1, -1 · Precision 2, +1, 30/15/-1, 0 | `german-mg-37t` |
| DP | soft | Same as the DT | `german-mg-13` |
| M2HB | soft | Support 5, 0, 35/20/-1, -2 · Precision 3, +1, 35/15/-1, 2, 0 | mix: `united-states-browning-m1919` with penetration 2, one less than the 2 cm guns, and the range and suppression of `soviet-union-maxim-m1910` |
| M1 Garand | soft | Support 2, +2, 40/20/-1, 0, reliability-3-plus | support profile of `german-fg-42` |
| BAR | soft | Assault 4, +1, 20/20/-2, -1, reliability-3-plus · Support 2, +2, 40/20/-1, 0, reliability-3-plus | `german-fg-42` |
| M1 bazooka | hard | HEAT 1, +2, 30/10/-1, sourced millimetres / 10, heat, one-shot | `german-panzerschreck-rpzb-54`; penetration by the rule of the armour points |
| 3-inch M7 | hard | APCBC 1, +2, 50/10/-1, calculated · HE 1, +2, 50/10/-1, 0, -2, area-3 | `soviet-union-76mm-m1` |
| 90 mm M3 | hard | APCBC 1, +2, 50/15/-1, calculated · HE 1, +2, 50/15/-1, 0, -3, area-4 | `soviet-union-d-10s` |
| 105 mm M2A1 | artillery | HE 1, +3, 50/25/-2, 4, -4, area-12, indirect | `german-lefh-18` |
| 57 mm M1 | hard | APCBC 1, +2, 40/15/-1, calculated · HE 1, +2, 40/15/-1, 0, -1, area-2 | `soviet-union-zis-2` |

## New vehicles (28)

| Unit | Type | Resources | Keywords | Role | Copied from |
| --- | --- | --- | --- | --- | --- |
| `german-jagdpanzer-38t` | tank-destroyer | fuel 5, logistics 8 | radio | | resources of `german-marder-iii` |
| `german-panzer-iv-hj` | tank | fuel 8, logistics 5 | radio | | `german-panzer-iv-g` |
| `german-panzer-iv-70` | tank-destroyer | fuel 8, logistics 8 | radio | | `german-jagdpanzer-iv` |
| `german-panzer-iii-fg` | tank | fuel 5, logistics 5 | radio | | `german-panzer-iii-j` |
| `german-panzer-iii-lm` | tank | fuel 5, logistics 5 | radio | | `german-panzer-iii-j` |
| `german-panzer-iii-n` | tank | fuel 5, logistics 5 | radio | | `german-panzer-iii-j` |
| `german-panzer-38t-ef` | tank | fuel 4, logistics 4 | radio | | `german-panzer-38t-a` |
| `german-stuh-42` | assault-gun | fuel 5, logistics 10 | radio | | mix: fuel of `german-stug-iii-g`, logistics of `german-wespe` (same howitzer) |
| `german-sd-kfz-10-4` | sp-anti-aircraft | fuel 3, logistics 5 | anti-air, open-topped, half-track, radio | | `german-sd-kfz-7-1`, with the fuel of the lighter `german-sd-kfz-250-9` |
| `soviet-union-kv-1-1941` | tank | fuel 10, logistics 10 | | | `soviet-union-is-1` |
| `soviet-union-t-26-1933` | tank | fuel 4, logistics 4 | | | `german-panzer-38t-a` |
| `soviet-union-bt-7` | tank | fuel 5, logistics 5 | | | `soviet-union-t-34-76-1941` |
| `soviet-union-t-60` | tank | fuel 3, logistics 3 | | | `german-panzer-i-a` |
| `soviet-union-t-70` | tank | fuel 4, logistics 4 | | | `soviet-union-su-76` (same chassis) |
| `soviet-union-su-122` | assault-gun | fuel 7, logistics 7 | radio | | `soviet-union-su-85` |
| `soviet-union-su-152` | assault-gun | fuel 10, logistics 10 | radio | | `soviet-union-isu-152` |
| `soviet-union-isu-122` | assault-gun | fuel 10, logistics 10 | radio | | `soviet-union-isu-152` |
| `soviet-union-ba-10` | mechanised | fuel 4, logistics 4 | reconnaissance | reconnaissance | `german-sd-kfz-231` |
| `soviet-union-ba-64` | mechanised | fuel 3, logistics 3 | open-topped, reconnaissance | reconnaissance | `german-sd-kfz-231`, with the resources of `german-sd-kfz-251-1` |
| `soviet-union-bm-13` | sp-artillery | fuel 5, logistics 6 | open-topped | | `german-panzerwerfer-42` |
| `united-states-m3-half-track` | mechanised | fuel 3, logistics 3 | open-topped, half-track, transport-10, radio | transport | `german-sd-kfz-251-1` |
| `united-states-m4a3-76-sherman` | tank | fuel 5, logistics 5 | radio | | `united-states-m4a3-sherman` |
| `united-states-m5a1-stuart` | tank | fuel 3, logistics 3 | radio | | `united-states-m3-stuart` |
| `united-states-m10` | tank-destroyer | fuel 5, logistics 5 | open-topped, radio | | resources of `united-states-m4-sherman` |
| `united-states-m18-hellcat` | tank-destroyer | fuel 5, logistics 5 | open-topped, radio | | resources of `united-states-m4-sherman` |
| `united-states-m36` | tank-destroyer | fuel 5, logistics 5 | open-topped, radio | | resources of `united-states-m4-sherman` |
| `united-states-m7-priest` | sp-artillery | fuel 5, logistics 10 | open-topped, radio | | `german-wespe` |
| `united-states-m8-greyhound` | mechanised | fuel 4, logistics 4 | open-topped, radio, reconnaissance | reconnaissance | `german-sd-kfz-231` |

The BM-13 and the Sd.Kfz. 10/4 have no armour. Their type requires a profile, so they get 0 mm on every side, and a
casualties threshold of 3, like the ZIS-5.

## New towed weapons (6)

| Unit | Type | Cost | Movement | Resources | Keywords | Copied from |
| --- | --- | --- | --- | --- | --- | --- |
| `german-3.7-cm-pak-36` | towed-anti-tank | 12 | Towed very light | fuel 1, logistics 4 | | `soviet-union-45mm-m1937` |
| `german-5-cm-pak-38` | towed-anti-tank | 18 | Towed light | fuel 2, logistics 6 | | `soviet-union-76mm-zis-3` (similar weight) |
| `german-2cm-flak-38` | towed-anti-aircraft | 14 | Towed light | fuel 2, logistics 6 | anti-air | `german-7.5cm-leig-18` (similar weight) |
| `soviet-union-37mm-61-k` | towed-anti-aircraft | 18 | Towed medium | fuel 3, logistics 10 | anti-air | mix: cost of `soviet-union-76mm-zis-3`, rest of `soviet-union-122mm-howitzer-m1938` |
| `united-states-57mm-m1` | towed-anti-tank | 22 | Towed light | fuel 2, logistics 6 | | `soviet-union-57mm-zis-2` |
| `united-states-105mm-m101` | towed-artillery | 21 | Towed medium | fuel 3, logistics 10 | | `german-10.5-cm-lefH-18` |

## New infantry (6)

| Unit | Role | Cost | Members / bases | Movement | Resources | Weapons | Copied from |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `german-medium-mortar-team` | mortar | 13 | 5 / 1 | Foot A | logistics 5 | 1 GrW 34, 4 Kar 98k | light mortar team, with the cost and logistics of `german-mg42-team` |
| `soviet-union-medium-mortar-team` | mortar | 11 | 5 / 1 | Foot A | logistics 5 | 1 82 mm mortar, 4 Mosin | `soviet-union-heavy-mg-team` |
| `soviet-union-anti-tank-rifle-team` | anti-tank | 9 | 2 / 1 | Foot A | none | 1 PTRD-41, 1 Mosin | `german-panzerschreck-team`, with the cost and members of `soviet-union-sniper` |
| `united-states-rifle-squad` | rifle | 10 | 10 / 2 | Foot A | logistics 5 | 1 BAR, 9 Garand | `german-wehrmacht-grenadier-squad` |
| `united-states-armoured-rifle-squad` | armoured-infantry | 11 | 10 / 2 | Foot B | logistics 5 | 10 Garand | `german-panzergrenadier-squad` |
| `united-states-bazooka-team` | anti-tank | 12 | 3 / 1 | Foot A | none | 1 bazooka, 2 Garand | `german-panzerschreck-team` |

Mortar teams get the keyword `indirect-fire`. The two American squads had 12 men: that is recorded as the historical
figure, and the game keeps 10, like the other squads.

## Corrected infantry

The costs are the current ones, except the three interpolated ones. "Members" are those of the game, which do not change.

| Unit | Weapons now | Weapons proposed | Years | Cost |
| --- | --- | --- | --- | --- |
| Rifle squad (USSR) | 10 Mosin | 1 DP, 9 Mosin | = | 9 |
| Guards rifle squad | none | 1 DP, 9 Mosin | = | 14 → 11 |
| Sniper (USSR) | none | 1 Mosin | = | 9 |
| Sniper team (Germany) | none | 1 Kar 98k | = | 9 |
| Grenadier squad | 1 MG, 8 Kar 98k | 1 MP 40, 1 MG, 8 Kar 98k | = | 10 |
| Panzergrenadier squad | 1 MG, 8 Kar 98k | 2 MG, 8 Kar 98k | from 1942 | 11 → 12 |
| Volksgrenadier squad | 1 MG, 8 StG 44, 1 Panzerfaust | 9 StG 44, 1 Panzerfaust | = | 13 |
| Fallschirmjäger squad | 10 FG 42 | 2 MG, 5 MP 40, 3 Kar 98k | = | 18 → 14 |
| Assault squad (Germany) | 10 MP 40 | = | from 1944 | 14 |
| Light mortar team | 1 mortar, 4 Kar 98k | = | until 1943 | 10 |
| Sturmpionier squad | flamethrower, MG, 6 MP 40 | = | from 1941 | 17 |
| Kompanietrupp | 5 MP 40, 5 Kar 98k | 2 MP 40, 8 Kar 98k | = | 10 |
| Pionier squad | none | 1 MG, 9 Kar 98k | = | 13 |

## Answers of the owner

- The tables are approved. Costs are interpolated between comparable units and will be adjusted with real games.
  - Guards rifle squad: 11, between the rifle squad (9) and its former cost (14), since it carries the same weapons.
  - Fallschirmjäger squad: 14, between the Grenadier squad (10) and its former cost (18), without its ten FG 42.
  - Panzergrenadier squad: 12, between its former cost (11) and the MG42 team (13), for its second machine gun.
- Snipers carry the normal rifle of their army. Their advantage comes from the keyword `sniper`, which they already have.
- The M2HB was left to our choice: it pierces light armour, with penetration 2 in its precision profile.
- The penetration of the ZiS-5, 20-K, A-19S and PTRD-41 is calculated from the tables of WikiTanks, instead of the 9, 5,
  18 and 3 of the table above (approved on 2026-12-22, after the implementation).
- The final costs, with the off-road speeds of WikiTanks, are approved.
- The F-34 of the T-34-76 uses the same table as the ZiS-5, as in WikiTanks: its penetration goes from 9 to 7 and the
  1941, 1942 and 1943 models cost 38, 38 and 41.
- The L-11 and the F-32 keep a hand-written penetration, lowered from 7 and 8 to 5 so that both stay below the F-34.
  WikiTanks gives only two distances for them, with ranges that look reversed.
