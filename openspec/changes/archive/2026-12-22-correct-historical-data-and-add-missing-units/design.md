# Design

## Context

See `proposal.md` for the motivation and `docs/reports/informe-unidades-historicas.md` for the evidence and links.

- Armour, movement, hit points, target size and vehicle cost are calculated. Correcting a fact is enough to correct
  the game value; no coefficient is touched.
- Infantry and towed weapons have hand-written cost, hit points and movement. So do the firing profiles of weapons,
  apart from penetration when there is a sourced table. These belong to the project owner.
- WikiTanks gives plates from horizontal. It gives an off-road speed for most vehicles, but no sustained march speed,
  and nothing on soft-skinned vehicles, field artillery or infantry organisation.
- Pages without a photograph already show a placeholder.

## Goals / Non-Goals

**Goals:** one rule for choosing values, so that two people would record the same; every points change explained.

**Non-Goals:** rebalancing. If a corrected unit feels wrong in play, that is a later change of coefficients or an
override with its reason.

## Decisions

### 1. WikiTanks replaces every value it gives, not only the ones marked KO

The review accepted differences up to 10 %. Keeping those would leave two conventions side by side: the Panther G
would get its sloped side and the Panther A would not. Rules for reading a page:

- The section of the variant is used, not that of the family. An entry that covers several variants uses their sum
  for units built and the full range of years.
- With a range, the current value stays if it is inside; otherwise the nearest end is taken.
- Values marked as doubtful or evidently repeated are not copied. The 1942 T-34 keeps its units built, because
  WikiTanks repeats those of 1941.
- `sourceUrl` becomes the WikiTanks page. The previous source moves to `sourceNotes` when it still supports a value,
  such as the sustained march speed.
- `reviewedAt` is updated: the content is being validated.

### 2. One plate for each side

The rule is in the spec. Turret plates were ruled out because they are often curved and WikiTanks gives no slope for
them. Using the strongest plate was ruled out because it picks nearly horizontal glacis plates. Curved plates are used
only when there is no flat one, and then the current slope stays. `exposed` is not reviewed.

IS-2: the 1943 front (120 mm at 30°) is used, not the 1944 one at 60°, because the entry starts in 1943.

### 3. Target values for vehicles

Armour is front/side/rear, in game points. It and the cost were obtained by running the current formulas over the
corrected entries, before adding any secondary weapon. "=" means no change. This table is the reference for the
implementation; vehicles not listed keep their values.

| Unit | New values | Armour | Cost |
| --- | --- | --- | --- |
| `german-elefant` | weight 70.6; road speed 30; front 200 mm / 25°; side 80 mm / 30°; rear 80 mm / 20° | 25/8/8 → 22/9/9 | 75 → 72 |
| `german-ferdinand` | weight 68.8; road speed 30; front 200 mm / 25°; side 80 mm / 30°; rear 80 mm / 20° | 25/8/8 → 22/9/9 | 75 → 72 |
| `german-grille` | crew 5; built 389; production to 1945; front 50 mm / 15°; side 15 mm / 10°; rear 15 mm / 10° | 3/2/1 → 5/2/2 | 20 → 22 |
| `german-hummel` | crew 6; front 30 mm / 20°; rear 20 mm / 10°; off-road speed 24 | = | 25 → 26 |
| `german-jagdpanther` | weight 45.4; built 413; production from 1943; front 80 mm / 55°; rear 40 mm / 35°; off-road speed 30 | 12/6/5 → 14/6/5 | 59 → 62 |
| `german-jagdpanzer-iv` | built 769; production to 1944; side 30 mm / 30°; rear 20 mm / 35°; off-road speed 18 | = | = |
| `german-ju-87` | weight 4.336; built 6000; production from 1936 | = | = |
| `german-marder-i` | crew 4; built 204; side 9 mm / 45°; rear 9 mm / 35°; off-road speed 17 | = | = |
| `german-marder-ii` | built 853; front 35 mm / 13°; rear 15 mm / 7°; off-road speed 20 | 3/2/1 → 4/2/2 | = |
| `german-marder-iii` | built 1766; front 50 mm / 17°; side 30 mm / 0°; rear 15 mm / 16°; off-road speed 20 | 5/2/1 → 5/3/2 | = |
| `german-mobelwagen` | side 30 mm / 0°; rear 25 mm / 0° | 8/3/2 → 8/3/3 | = |
| `german-nashorn` | front 30 mm / 20°; side 20 mm / 0°; rear 20 mm / 10°; off-road speed 24 | 3/2/1 → 3/2/2 | 44 → 45 |
| `german-panther-a` | side 40 mm / 40°; off-road speed 30 | 14/4/5 → 14/5/5 | 51 → 52 |
| `german-panther-d` | built 842; side 40 mm / 40°; off-road speed 30 | 14/4/5 → 14/5/5 | 51 → 52 |
| `german-panther-g` | weight 45.5; built 2953; side 50 mm / 40°; off-road speed 30 | 14/5/5 → 14/7/5 | 51 → 53 |
| `german-panzer-38t-a` | front 25 mm / 17°; rear 15 mm / 12°; off-road speed 15 | = | 20 → 19 |
| `german-panzer-i-a` | built 1190; front 13 mm / 21°; side 13 mm / 21°; rear 13 mm / 22°; off-road speed 12 | = | = |
| `german-panzer-ii-a` | built 1033; production from 1937; production to 1940; front 14.5 mm / 9°; side 14.5 mm / 0°; rear 14.5 mm / 9°; off-road speed 15 | = | 16 → 15 |
| `german-panzer-iii-j` | built 1521; rear 50 mm / 15° | 5/3/3 → 5/3/5 | = |
| `german-panzer-iv-a` | road speed 32; production from 1937; production to 1938; front 14.5 mm / 9°; side 14.5 mm / 0°; rear 14.5 mm / 10°; off-road speed 17 | 2/2/1 → 1/1/1 | 19 → 18 |
| `german-panzer-iv-bc` | weight 18.5; built 182; production from 1938; front 30 mm / 9°; side 14.5 mm / 0°; rear 14.5 mm / 10°; off-road speed 20 | 3/2/2 → 3/1/1 | = |
| `german-panzer-iv-d` | road speed 42; production to 1940; front 30 mm / 9°; rear 20 mm / 10°; off-road speed 20 | = | = |
| `german-panzer-iv-g` | built 1927; rear 20 mm / 10°; off-road speed 20 | = | = |
| `german-panzerwerfer-42` | crew 3; built 300; production to 1945 | = | = |
| `german-sd-kfz-222` | road speed 85; front 8 mm / 37°; side 8 mm / 35°; rear 8 mm / 31° | - → 1/1/1 | 16 → 18 |
| `german-sd-kfz-231` | weight 8.15; built 279; production from 1937; production to 1941; front 18 mm / 35°; side 8 mm / 35°; rear 10 mm / 35°; off-road speed 31 | = | = |
| `german-sd-kfz-234-2` | road speed 90; front 30 mm / 35°; side 8 mm / 30°; rear 10 mm / 22°; off-road speed 33 | = | = |
| `german-sd-kfz-250-8` | weight 6.3; front 14.5 mm / 30°; side 8 mm / 35°; rear 10 mm / 10°; off-road speed 10 | = | 18 → 15 |
| `german-sd-kfz-250-9` | weight 6.02; production from 1942; front 14.5 mm / 30°; side 8 mm / 35°; rear 10 mm / 10°; off-road speed 10 | = | 16 → 14 |
| `german-sd-kfz-251-1` | front 14.5 mm / 21°; side 8 mm / 35°; rear 8 mm / 30°; off-road speed 20 | = | 14 → 13 |
| `german-sd-kfz-251-1-ii` | front 14.5 mm / 21°; side 8 mm / 35°; rear 8 mm / 30°; off-road speed 20 | = | 20 → 19 |
| `german-sd-kfz-7-1` | weight 11.53 | = | = |
| `german-stug-iii-a-e` | built 820; rear 30 mm / 30°; off-road speed 24 | = | 23 → 24 |
| `german-stug-iii-f` | weight 23.2; rear 30 mm / 30°; off-road speed 24 | = | 31 → 32 |
| `german-stug-iii-g` | built 8423; road speed 40; front 80 mm / 10°; side 30 mm / 11°; rear 50 mm / 10°; off-road speed 24 | 8/3/3 → 8/3/5 | 35 → 36 |
| `german-stug-iv` | front 80 mm / 10°; side 30 mm / 11°; rear 30 mm / 0°; off-road speed 21 | 8/3/2 → 8/3/3 | 35 → 36 |
| `german-sturmpanzer-iv` | side 50 mm / 15°; rear 30 mm / 0°; off-road speed 24 | 13/5/2 → 13/5/3 | 41 → 42 |
| `german-sturmtiger` | weight 68; road speed 40; production from 1943; production to 1945; side 82 mm / 0°; rear 82 mm / 8°; off-road speed 16 | = | = |
| `german-tiger-i` | road speed 45.4; rear 80 mm / 9°; off-road speed 20 | = | 48 → 49 |
| `german-tiger-ii` | built 489 | = | = |
| `german-wespe` | front 30 mm / 15°; side 15 mm / 0°; rear 15 mm / 19°; off-road speed 20 | 2/1/1 → 3/2/2 | 18 → 20 |
| `soviet-union-is-1` | built 107; side 90 mm / 15°; rear 60 mm / 49°; off-road speed 19 | 14/9/7 → 14/9/9 | 49 → 50 |
| `soviet-union-is-2` | built 3475; front 120 mm / 30°; side 90 mm / 15°; rear 60 mm / 49°; off-road speed 19 | 12/9/6 → 14/9/9 | 55 → 58 |
| `soviet-union-isu-152` | weight 47.3; front 75 mm / 30°; side 60 mm / 25°; rear 60 mm / 10°; off-road speed 19 | 10/6/6 → 9/7/6 | 46 → 47 |
| `soviet-union-su-100` | road speed 48; side 45 mm / 20°; off-road speed 40 | = | 48 → 51 |
| `soviet-union-su-76` | front 35 mm / 20°; side 15 mm / 20°; rear 15 mm / 0°; off-road speed 32 | 4/2/1 → 4/2/2 | 24 → 26 |
| `soviet-union-su-85` | side 45 mm / 20°; rear 45 mm / 20°; off-road speed 40 | = | 38 → 41 |
| `soviet-union-t-34-76-1940` | weight 26.3; built 400; road speed 55; production to 1941; front 45 mm / 60°; side 45 mm / 40°; rear 45 mm / 42°; off-road speed 40 | 5/2/2 → 9/6/6 | 29 → 38 |
| `soviet-union-t-34-76-1941` | built 3111; road speed 55; production to 1942; front 45 mm / 60°; side 45 mm / 40°; rear 45 mm / 42°; gun `soviet-union-f-34-76-2`; off-road speed 40 | 5/2/2 → 9/6/6 | 30 → 40 |
| `soviet-union-t-34-76-1942` | weight 28.5; road speed 55; front 45 mm / 60°; side 45 mm / 40°; rear 45 mm / 42°; gun `soviet-union-f-34-76-2`; off-road speed 40 | 7/2/2 → 9/6/6 | 32 → 40 |
| `soviet-union-t-34-76-1943` | built 10760; road speed 55; production from 1942; front 60 mm / 60°; side 45 mm / 40°; rear 45 mm / 42°; off-road speed 40 | 7/2/2 → 12/6/6 | 33 → 43 |
| `soviet-union-t-34-85` | built 22559; front 60 mm / 60°; side 45 mm / 40°; rear 45 mm / 42°; off-road speed 30 | 6/5/4 → 12/6/6 | 40 → 47 |
| `united-states-m3-stuart` | front 45 mm / 23°; side 25 mm / 0°; rear 25 mm / 0°; off-road speed 32 | = | = |
| `united-states-m4-sherman` | rear 38 mm / 10°; off-road speed 18 | = | 35 → 34 |
| `united-states-m4a1-sherman` | weight 30.26; rear 38 mm / 10°; off-road speed 18 | = | 35 → 34 |
| `united-states-m4a2-sherman` | weight 31.8; rear 38 mm / 10°; off-road speed 27 | = | 35 → 36 |
| `united-states-m4a3-sherman` | rear 38 mm / 22°; gun `soviet-union-75mm-m3`; off-road speed 26 | = | 40 → 36 |
| `united-states-m4a4-sherman` | rear 38 mm / 10° | = | = |

Other corrections:

- `german-panzer-ii-a` is available from 1937, when its production starts.
- `german-stug-iii-a-e` is available until 1942, when its production ends. Today it stops in 1940.
- `german-sd-kfz-222` also needs `exposed`; it is open-topped, so the value is 0.
- `german-panzerwerfer-42` keeps its armour: its WikiTanks page is empty.
- `german-sd-kfz-251-1` notes that 15,252 is the total of every variant.
- Off-road speeds come from the mobility table of each page. The Grille, Ostwind, Sd.Kfz. 7/1 and Panzerwerfer have
  none there and keep theirs.
- Secondary machine guns follow the page of each vehicle: two DT in the T-34, two M1919 and one M2 in the Sherman, and so on.
  They do not change the cost, which uses the best penetration of the vehicle, but they do change its fire.

Towed weapons: 15 cm sFH 18 (6,756 built, crew 7), PaK 43 (3.65 t), FlaK 36 (crew 10), M-42 (crew 6), ZiS-2
(1.25 t, crew 7), ZiS-3 (1.116 t, crew 7), PaK 40 (1.425 t). None changes a game value.

### 4. Infantry: correct facts, keep the bases

`historical.members` holds the real strength. `game.members` and `baseCount` stay, since they follow the figures on
the bases. Weapons and years change as follows. Costs stay until the owner decides otherwise.

| Unit | Change | Source |
| --- | --- | --- |
| Rifle squad (USSR) | 1 DP and 9 Mosin; 11 men in 1941, 9 from July 1942 | bayonetstrength.uk |
| Guards rifle squad | 1 DP and 9 Mosin | bayonetstrength.uk |
| Sniper (USSR) / sniper team (Germany) | 1 rifle of their army each | USSR: bayonetstrength.uk; Germany: Warfare History Network (worked in pairs) |
| Grenadier squad | 1 MP 40 for its leader, 1 MG, 8 rifles; 9 men from December 1943 | bayonetstrength.uk |
| Panzergrenadier squad | From 1942; 2 MG and the rest rifles | Niehorster, KStN 1114c |
| Volksgrenadier squad | StG 44 for the whole squad, no MG; 9 men, later 8. Keeps its Panzerfaust | bayonetstrength.uk |
| Fallschirmjäger squad | 2 MG, 5 MP 40 and 3 rifles instead of ten FG 42 | Wikipedia, 3rd Parachute Division |
| Assault squad (Germany) | From 1944: the only full MP squads found are those of the Volksgrenadier | bayonetstrength.uk |
| Light mortar team | Until 1943; 3 men | bayonetstrength.uk |
| Sturmpionier squad | From 1941, the year of the Flammenwerfer 41 | Wikipedia |
| Kompanietrupp | 2 MP 40 and 8 rifles; 12 men | Niehorster, KStN 131n |
| Pionier squad | 1 MG and rifles; 14 men in 1939 | Niehorster, KStN 711 (R) |

The MP 40 entry starts in 1940, but the Grenadier squad and the Kompanietrupp are available from 1939. The entry will
also cover its predecessor, the MP 38, and start in the year of that weapon, with a source for it. Delaying both units
to 1940 was ruled out: Germany would have no rifle squad for 1939.

No source was found for three facts. Each entry says so in its notes and leaves out the real strength:

- Sturmpionier squad: the source describes the flamethrower platoons of an assault engineer battalion, not the squad.
- Panzerschreck team: its number of men.
- Fallschirmjäger squad: the source gives its machine guns and submachine guns, not its number of men.

### 5. The new units

One entry for each variant with its own section, choosing the most numerous. Ids follow the existing pattern.

| Germany | Main weapon |
| --- | --- |
| `german-jagdpanzer-38t` (Hetzer) | `german-kwk-40-l48` |
| `german-panzer-iv-hj` | `german-kwk-40-l48` |
| `german-panzer-iv-70` (V) | `german-kwk-42-l70` |
| `german-panzer-iii-fg` | new: 5 cm KwK 38 L/42 |
| `german-panzer-iii-lm` | `german-kwk-39` |
| `german-panzer-iii-n` | `german-kwk-37-l24` |
| `german-panzer-38t-ef` | `german-kwk-38t` |
| `german-stuh-42` | new: 10.5 cm StuH 42 |
| `german-sd-kfz-10-4` | new: 2 cm FlaK 38 |
| `german-2cm-flak-38` | new: 2 cm FlaK 38 |
| `german-3.7-cm-pak-36` | new: 3.7 cm PaK 36 |
| `german-5-cm-pak-38` | new: 5 cm PaK 38 |
| `german-medium-mortar-team` | new: 8 cm Granatwerfer 34 |

| Soviet Union | Main weapon |
| --- | --- |
| `soviet-union-kv-1-1941` | new: 76.2 mm ZiS-5 |
| `soviet-union-t-26-1933` | new: 45 mm 20-K |
| `soviet-union-bt-7` | new: 45 mm 20-K |
| `soviet-union-t-60` | new: 20 mm TNSh |
| `soviet-union-t-70` | new: 45 mm 20-K |
| `soviet-union-su-122` | `soviet-union-m-30` |
| `soviet-union-su-152` | `soviet-union-ml-20s` |
| `soviet-union-isu-122` | new: 122 mm A-19S |
| `soviet-union-ba-10` | new: 45 mm 20-K |
| `soviet-union-ba-64` | new: DT |
| `soviet-union-bm-13` | new: 132 mm M-13 |
| `soviet-union-37mm-61-k` | new: 37 mm 61-K |
| `soviet-union-anti-tank-rifle-team` | new: PTRD-41 |
| `soviet-union-medium-mortar-team` | new: 82 mm mortar |

| United States | Main weapon |
| --- | --- |
| `united-states-rifle-squad` | new: M1 Garand and BAR |
| `united-states-armoured-rifle-squad` | M1 Garand |
| `united-states-bazooka-team` | new: M1 bazooka |
| `united-states-m3-half-track` | `united-states-browning-m1919` |
| `united-states-m4a3-76-sherman` | `soviet-union-76mm-m1` |
| `united-states-m5a1-stuart` | `united-states-37mm-m6` |
| `united-states-m10` | new: 3-inch M7 |
| `united-states-m18-hellcat` | `soviet-union-76mm-m1` |
| `united-states-m36` | new: 90 mm M3 |
| `united-states-m7-priest` | new: 105 mm M2A1 |
| `united-states-m8-greyhound` | `united-states-37mm-m6` |
| `united-states-57mm-m1` | new: 57 mm M1 |
| `united-states-105mm-m101` | new: 105 mm M2A1 |

The off-road speed of the BA-10 was not found: it uses that of the BA-64, and its notes say so. The BM-13 uses the speed
of its truck on dirt roads. The heavy DShK machine gun of the IS-2, SU-152, ISU-122 and ISU-152 is not among the approved
weapons and is left out.

The front of the M7 Priest is its 13 mm superstructure: the thicker hull front is curved, so the rule of section 2 leaves
it out, as in the M10 and the M36.

The other new weapons are the DP and the M2HB. The American guns with a `soviet-union-` prefix keep their ids:
renaming them is a separate matter.

Reconnaissance vehicles, transports, mortar and anti-tank teams get the matching role, so they enter the existing
company slots by themselves. `8cm-mortar-support` excludes the 5 cm mortar team, which it accepts today only for
lack of another.

### 6. The owner approves the hand-written values first

`values.md`, next to this file, will list every value the ruleset does not calculate: firing profiles, resilience,
recovery, morale, resources and keywords, plus cost, hit points and movement of infantry and towed weapons. Each
proposal copies a comparable existing entry and names it (PaK 38 from PaK 40, for example). No new file is created
with a value the owner has not accepted. Placeholders in the catalogue were ruled out: nothing would tell them apart
from balanced values.

### 7. The ruleset version announces the change

Lists compare the ruleset version, not the catalogue. Raising `version` to 0.3.0 without touching coefficients shows
the existing notice. A separate catalogue version would mean a new storage format for the same message.

## Risks / Trade-offs

- [Lists with T-34s go over their points: each costs 6 to 8 more] → The notice explains it; limits never prevent
  saving.
- [WikiTanks is a wiki and can be wrong] → Each entry cites its page and date, and an override can state a reason.
- [The Tiger I gets 45 km/h, its maximum, instead of the usual 38] → Its cross-country movement uses
  the off-road speed, which only goes from 18 to 20.
- [German units with StG 44 or MP 40 may be worth another cost] → The owner sees them in `values.md`.
- [Some off-road speeds of WikiTanks look odd: 40 km/h for the T-34-76 but 30 for the T-34-85, and 10 for the Sd.Kfz.
  250] → They are applied as they are, by the rule above, and pointed out to the owner. An override can correct them.
- [Many files at once] → Corrections and additions are separate groups that can be released on their own.

## Migration Plan

No storage change and no renamed ids. Corrections go first and can be released alone. To go back, revert the data and
raise the version again, so that the notice reappears.
