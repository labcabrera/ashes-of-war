# Proposal

## Why

The profile of a unit names its keywords but does not say what they do: the player has to leave the unit, open the rules
and look for the entry. The rules are already written in one chapter, so the profile can show them.

## What Changes

- Keywords in the profile of a unit and in the comparison of units become buttons that open a dialog with their rule, read
  from the Keywords chapter.
- The dialog moves between the keywords of the unit, and follows the links from one rule to another, without closing.
- From the dialog, the player can open the entry in the rules or the list of units with that keyword.
- A keyword without a finished rule says that it is pending. Notes marked `TODO` are not shown.
- The catalogue can be filtered by Transport, whatever its capacity.
- In the Keywords chapter, each entry used by the catalogue gets the anchor of its keyword, which corrects the one of HQ.
  The existing mentions of other entries become links. The rules themselves are not changed.

Not included: writing the rules that are missing, giving Reconnaissance and Low Reliability their value X, keywords in
cards, tables and the printed list, and the rules of weapons.

## Capabilities

### New Capabilities

- `keyword-reference`: consulting what the keywords of a unit do without leaving it.

### Modified Capabilities

- `unit-search`: adds the filter by keyword, which ignores the value that some keywords carry.

## Impact

- `UnitFullPage`, `UnitComparePage`, `src/utils/unitKeywords.ts`, `src/hooks/useUnitData.ts` and `src/domain/search`.
- New components for the keywords and their dialog. `src/utils/asciidoc.ts` returns single sections of a text.
- `public/content/rules/es/keywords.adoc` (anchors and links), both translation files and `AGENTS.md`.
- Unit ids, game data, costs, saved armies and dependencies do not change.
