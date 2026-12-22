# Design

## Context

See `proposal.md` for the motivation. Facts that shape the approach:

- `companySlots` flattens groups by multiplying limits, so it cannot tell one section from another.
- The catalogue has 94 units; 19 are infantry, where the type says nothing about the function.
- Two company types exist, both German. The NATO images are 12 PNG files in two styles and sizes.
- `store.ts` does not know the catalogue; the conversion needs it to place units.

## Goals / Non-Goals

**Goals:** adding a unit never requires editing companies; one list model and one diagram; no unit lost on migration.

**Non-Goals:** historically accurate companies, minimum number of optional slots, limits on the number or mix of
companies, new units, changes to costs or profiles.

## Decisions

### 1. Units declare roles, slots declare what they accept

```jsonc
// unit
"roles": ["machine-gun"]
// company type
{ "id": "hmg-support", "min": 0, "max": 2, "accepts": { "roles": ["machine-gun"] } }
{ "id": "anti-tank", "min": 0, "max": 2, "accepts": { "types": ["towed-anti-tank", "tank-destroyer"] } }
```

`accepts` has `roles`, `types`, `include` and `exclude`, at least one of the first three. Roles and types are both
required when both are given; `exclude` always wins. Faction comes from the company and years from the list.

Roles form a closed list: `command`, `rifle`, `assault`, `armoured-infantry`, `airborne`, `machine-gun`, `mortar`,
`anti-tank`, `sniper`, `engineer`, `medic`, `reconnaissance`, `transport`. They are required for infantry and optional
elsewhere. They stay apart from `keywords`, which are game rules: changing where a unit fits must not change how it plays.

Rejected: ids in slots (every unit means reviewing every company, and omissions are silent); type only (too wide for
infantry); free-text tags (typos are silent).

Initial roles, to be reviewed by the owner:

| Role | Units |
| --- | --- |
| command | `german-kompanietrupp` |
| rifle | `german-wehrmacht-grenadier-squad`, `german-wehrmacht-volksgrenadier-squad`, `soviet-union-rifle-squad`, `soviet-union-guards-rifle-squad` |
| assault | `german-wehrmacht-assault-squad`, `soviet-union-assault-squad` |
| armoured-infantry | `german-panzergrenadier-squad` |
| airborne | `german-fallschirmjager` |
| machine-gun | `german-mg42-team`, `soviet-union-heavy-mg-team` |
| mortar | `german-wehrmacht-light-mortar-team` |
| anti-tank | `german-panzerschreck-team` |
| sniper | `german-sniper-01`, `soviet-union-sniper` |
| engineer | `german-pionier-squad`, `german-sturmpionier-squad` |
| medic | `german-sanitatsunteroffizier`, `soviet-union-field-medic` |
| reconnaissance | vehicles and motorcycles with the `reconnaissance` keyword |
| transport | `german-sd-kfz-251-1`, `soviet-union-zis-5` |

### 2. A fixture records which units fit each slot

A test writes `company / slot -> units` to `tests/fixtures/`, like the catalogue values. Automatic matching is only safe
if its effects are visible: a new unit shows up in the diff in every slot it enters.

### 3. Company rules are groups or slots

A rule has either `children` (group) or `accepts` (slot), never both. `role`, `unitType` and `unitId` disappear from
rules. The ids of the two existing company types are kept, and their slot ids where the slot remains.
`draft: true` marks a company type that has not been reviewed.

### 4. One list model for both modes

`Army` gains `mode: 'free' | 'companies'`. Nodes are `army > company > group* > unit`. A company without `companyTypeId`
is a free company. A free list has exactly one, which the interface does not mention. Groups replace `platoon` and
`section` and store the `slotId` of their rule, so each section is a node with its own checks.

The mode is stored, not deduced: a list of companies that so far has only a free company would look like a free list.
Going from free to companies only changes the mode. The opposite is not offered because it would discard structure.

In a company with a type, each position is one unit node with quantity 1. Free companies keep quantities.

### 5. Conversion to version 5

1. Lists with a typed company or with more than one company become `companies`; the rest, `free`.
2. Companies without a type become free companies with the units of their platoons and sections.
3. In typed companies, each unit goes to its stored slot if it still qualifies, else to the first free position it
   qualifies for, opening groups up to their maximum. Mandatory positions come first.
4. The rest, and units directly under the army, go to a free company named "Unassigned".

Quantities are only split up to the free positions. A stored quantity can be any number, so splitting it blindly could
create millions of nodes. Catalogue data is passed to `migrateArmiesStore` as an argument, which keeps the domain free of
app imports.

Imported files follow the same path. Tests compare units and points before and after for versions 1 to 4.

### 6. Diagram built with CSS, without a graph library

The structure is a tree of three or four levels, so nested lists with connecting lines are enough. They give screen
readers the hierarchy for free, print well and need no layout code. A graph library would add weight, panning and zooming
to something that fits in the page. On narrow screens the tree becomes an indented vertical list.

Mandatory boxes have a solid border and their colour; optional ones a dashed border and another. An empty mandatory
slot in the builder adds the error colour, an icon and text. Colours come from the theme.

The slots of the company itself share the first column, so that its groups fit side by side.

One component draws both views. The catalogue shows the type ("2-3" on repeated boxes); the builder shows the real
groups and positions, with a button to add optional ones.

### 7. Symbols are inline SVG

A component draws a common frame and composes each symbol from a few shapes (oval, cross, dot...), so style and line
width cannot diverge and symbols follow the theme colours. Shapes are taken from published NATO symbology (APP-6) and
the source is noted in the code; where it has no exact equivalent, such as the infantry sniper or assault gun as used
here, a close composition is documented.

The diagram always uses these symbols. The existing pictogram/NATO setting still applies elsewhere, and its NATO option
uses the new symbols too. The old PNG files in `nato/` are deleted. A box shows the symbol of its unit, or that of the
first role or type its slot accepts when empty.

### 8. Photographs show what has been chosen

A filled slot shows the photograph of its unit with the symbol on top; an empty one, only the symbol. Company cards
show their main unit, worked out from the slots and the year of the list, so there are no covers to maintain.

### 9. Example companies

They only use units already in the catalogue. Sizes are examples for playing, not historical claims, and are drafts.

| Company | Mandatory | Optional |
| --- | --- | --- |
| German infantry | command; 2 sections of 2 rifle squads | third section, third squad per section, 2 machine guns, mortar, anti-tank team, anti-tank gun, artillery, medic |
| German Panzergrenadier | as today: command; 2 sections with command and 2 squads | as today, with transport per squad |
| German tank | command tank; 2 platoons of 3 tanks | third platoon, up to 5 tanks each, reconnaissance, 2 self-propelled anti-aircraft |
| Soviet rifle | 2 platoons of 2 rifle squads | third platoon, third squad per platoon, 2 machine guns, 2 anti-tank guns, assault squad, sniper, medic |
| Soviet tank | command tank; 2 platoons of 2 tanks | third platoon, third tank per platoon, assault gun or tank destroyer |
| US tank | command tank; 2 platoons of 3 tanks | third platoon, up to 5 tanks each |

Gaps in the catalogue: there is no Soviet command unit, so that rifle company has no command slot; there is no US
infantry; and the German mortar slot takes the light mortar because there is no 8 cm mortar.

## Risks / Trade-offs

- [A wrong role puts a unit in many slots] → the fixture shows every slot affected.
- [Users lose platoon and section names] → documented; units, quantities, labels and points are kept.
- [Earlier releases cannot read version 5] → they already refuse unknown versions without overwriting them.
- [Large companies are wide] → vertical layout on narrow screens; checked with the largest company.

## Migration Plan

Release as a normal version. There is no way back for a browser that has saved version 5, so the conversion is tested
with lists exported by 0.1.1 and 0.1.2 before release.
