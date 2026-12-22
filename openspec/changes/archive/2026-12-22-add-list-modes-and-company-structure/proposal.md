# Proposal

## Why

The army builder is one free tree in which company types only add hints, so it serves neither players who just want
a list of units nor those who want to fill a real company. Slots are linked to units either by type, which is too
wide (a sniper can be the headquarters), or by id, which leaves nothing to choose and grows with every new unit.

## What Changes

- Lists are created in one of two modes: **free**, a plain list of units, or **companies**, with one or more companies.
- A company follows a company type or is a **free company**, a block without structure. A free list is a list with
  a single free company, so both modes share one model.
- Units declare the roles they play and slots declare the roles or types they accept. Unit ids are only used for
  exceptions. **BREAKING** for the company data files, whose format changes.
- Groups such as sections are created and checked one by one, not by adding up their totals.
- Companies are drawn as a tree of boxes that tells mandatory and optional slots apart. The catalogue and the builder
  use the same diagram; in the builder, slots are filled from it and missing mandatory ones are shown as errors.
- One consistent set of NATO-style symbols replaces the current mixed images and adds symbols for infantry roles.
- Example companies for Germany, the Soviet Union and the United States, marked as drafts.
- Saved lists are migrated to the new structure. Platoon and section names given by hand are lost; units are not.

## Capabilities

### New Capabilities
- `company-catalogue`: company types, how units qualify for their slots, their diagram and the unit symbols.

### Modified Capabilities
- `army-builder`: list modes, free companies, filling slots and reporting incomplete ones.
- `saved-armies`: conversion of existing lists to the new structure.

## Impact

- Data: `roles` in unit files, new format of `src/data/companies`, new example companies and their texts.
- Code: `src/domain/schema`, `src/domain/army`, `src/components/{army,companies}`, the builder, print and company pages.
- Storage: `ARMIES_SCHEMA_VERSION` goes from 4 to 5. Earlier releases cannot open files exported by the new one.
- No new dependencies. No unit cost or profile changes.
