# Design

## Context

See proposal.md for the motivation. Keywords are strings such as `radio` or `transport-10`; the schema lists the valid
ones. The Keywords chapter exists only in Spanish and is loaded as text and converted in the browser. Asciidoctor weighs
about 775 kB and today only the reading pages load it. Of the 14 keywords in use, 7 have no entry, and Medic only a `TODO`.

## Goals / Non-Goals

**Goals:**

- One text for each rule, in the AsciiDoc file.
- The owner completes a rule by editing only that file.

**Non-Goals:**

- Previews on hover, which do not exist on a phone.
- Keeping the open dialog in the address.

## Decisions

**The anchor of an entry is the keyword without its value.** `transport-10` looks for `[#transport]`, and
`reconnaissance` for `[#reconnaissance]`, which is the entry titled "Recon X". A table of equivalences in the code was
discarded: it would have to be changed with each new entry. The anchors `recon`, `unreliable` and the repeated `hidden`
of HQ change; nothing links to them.

**One function separates a keyword into family and values.** It is in `src/domain`, and the filter, the labels and the
dialog use it. The filter compares families, so the addresses already shared keep working.

**The rule is taken from the converted chapter.** `asciidoc.ts` converts the chapter once and returns the content of the
section with an id, without its heading. Blocks that contain `TODO` are removed; if nothing is left, the rule is
pending. Cutting the AsciiDoc source with expressions was discarded because it breaks with anchors, notes and tables.

**The dialog is loaded when it is first opened**, with its own chunk that shares Asciidoctor with the reading pages. The
profile does not get heavier. The styles of the texts move to `asciidocStyles.ts` for the same reason. Meanwhile, the dialog is already open with its name and a progress mark.

**Links are written in the AsciiDoc.** `<<hq,HQ>>` gives a `#hq` link that works in the chapter, and the dialog shows it in
place when it is an entry of the chapter. Finding the names in the text automatically was discarded: "radio" or "rara" are
also ordinary words. Links to other pages close the dialog and use the router.

**One dialog, at the bottom on a phone.** It is a MUI `Dialog` with other position and width there. The keywords of the unit
are the same chips, with `aria-pressed`, weight and a mark on the current one.

**A test watches the pending ones.** It lists the keywords known to have no rule, and fails only when the catalogue uses
another one without it. Writing a rule never breaks it.

## Risks / Trade-offs

- [A first opening on a slow connection waits for 775 kB] → progress mark; the browser keeps it afterwards.
- [Most units will show some pending rule: Open-topped has 23] → the dialog says it plainly; the owner completes them.
- [Notes for the design of the game inside a rule are shown] → only what is marked `TODO` is hidden, as in the chapter.
- [An anchor deleted by mistake turns a rule into pending] → the same test detects it.
