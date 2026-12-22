# Tasks

## 1. Roles and company data

- [x] 1.1 Add the closed list of roles and `roles` to the unit schema, required for infantry; verify with schema tests
- [x] 1.2 Tag the units as in the design table; verify that the catalogue validates and no game value changes
- [x] 1.3 Replace the company rule schema with groups and slots with `accepts`, plus `draft`; test invalid combinations
- [x] 1.4 Add the matching of units and slots to the domain; test roles, types, both, include, exclude and faction
- [x] 1.5 Convert the two German companies and add the four new examples with English and Spanish texts; verify that validation passes
- [x] 1.6 Add the slot-to-units fixture and the checks for empty slots and unknown ids; verify that each check fails with a bad entry
- [x] 1.7 Document roles and companies in `AGENTS.md` and `README.md`; verify the documented commands

## 2. List model and conversion

- [x] 2.1 Add `mode`, free companies and groups to the army types and edits; test creating, filling, emptying, adding and removing groups
- [x] 2.2 Check each group on its own and list the missing slots and wrong units; test the scenarios of the spec
- [x] 2.3 Convert versions 1 to 4 to version 5; test every scenario, huge quantities and equal units and points before and after
- [x] 2.4 Verify copies, exports, imports and backups with version 5 and with files from 0.1.1 and 0.1.2
- [x] 2.5 Update the saved armies section of `AGENTS.md`; verify it matches the code

## 3. Symbols and diagram

- [ ] 3.1 Draw the symbols for every type and role with their text equivalents; test that none is missing or repeated and review them on one page
- [ ] 3.2 Use them for the NATO setting and delete the old PNG files; verify that no page requests a missing image
- [ ] 3.3 Build the diagram and use it in the company pages, with the draft notice; test mandatory, optional and nested boxes
- [ ] 3.4 Check the diagram on a phone width, with the keyboard, in greyscale and with the largest company; verify with screenshots

## 4. Army builder

- [ ] 4.1 Choose the mode when creating a list and allow going from free to companies; test both
- [ ] 4.2 Build the free list view; test adding, changing and removing units
- [ ] 4.3 Build the companies view: add companies, fill slots from the diagram, add and remove groups; test each action
- [ ] 4.4 Show missing mandatory slots on the slot, the company and the summary with links; test that saving still works
- [ ] 4.5 Update the printable view with the structure and what is missing; test it
- [ ] 4.6 Remove the previous tree editor and its unused texts; verify that both languages have the same keys

## 5. Integration

- [ ] 5.1 Run `make check`, open every page in both languages without errors and load a list saved by 0.1.2 in the browser
