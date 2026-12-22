# Design

## Context

- The prototype the owner chose is the reference for the look: https://claude.ai/artifact/PdjWWYntBimiLWd9e5Syg6
- Styles come from `src/theme.ts` and `sx`. Some components have colours of their own: `asciidoc.ts`, `UnitCard`,
  `HomePage`, `CompanyDiagram`, `CompanyCard`, `photoCard`, `RulesChapterList`, `AppHeader` and three pages.
- Six routes load their code on demand behind one `Suspense`, which shows a spinner on the whole screen.
- 48 of the 94 unit photographs are less than 600 pixels wide.

## Goals / Non-Goals

**Goals:** one look decided in the theme, movement that explains what changed, and no loss of speed or legibility.

**Non-Goals:** the full-screen cover and the stamp taken from the other two prototypes, which the owner did not ask
for; a light theme; new photographs; reviewing the content of the existing ones; changing the flags of other factions.

## Decisions

### 1. Colours live in the theme
| Token | Value | Use |
| --- | --- | --- |
| Ground / panel | `#1b211a` / `#283025` | Page, and cards, tables and dialogs |
| Text / secondary | `#ece7d3` / `#b9b89f` | 13.2 and 8.1 to 1 on the ground |
| Red | `#ff6b52` | Main actions, current section, missing units. 4.9 to 1 on panels |
| Blue | `#8cc0e4` | Links, focus, mandatory and filled slots, diagram lines |
| Line / control edge | `#59634c` / `#7d8868` | Decorative lines; edges that must be seen |

Main actions are red with dark text. Errors use the same red, always with an icon and a text. Colours fixed in
components move to the theme. A unit test calculates the contrast of the pairs in use.

### 2. Typefaces through Fontsource
Barlow Condensed for headings, figures and navigation, and Barlow for text, Latin subset and only the weights in use.
Vite puts them in the bundle. Google Fonts would be an external service, which the project does not allow.

### 3. One page heading component
`PageHeading` renders the `h1`, the introduction and the actions on the right. It replaces headings of four different
sizes and weights. Sections use `h2` and `h3` from the theme.

### 4. The ground is a static image
The contour lines are an SVG file, generated once and kept faint, behind the content. Panels, tables and the rules are
opaque. A canvas or lines calculated on each visit would cost time on phones for the same look.

### 5. Page changes with the browser's own transitions
React Router supports View Transitions through `viewTransition` in links and `navigate`. No animation library is
needed, and browsers without support simply change page. The travelling photograph is a shared transition name, given
only to the card that was pressed, because names must be unique on the page.

Routes change from `React.lazy` to the `lazy` property of the router, so that the change waits for the code instead of
animating towards a spinner. A thin line under the header shows that it is loading.

### 6. Scroll position
`ScrollRestoration` of React Router, keyed so that changing filters does not move the page. Without it the photograph
would travel to a profile opened halfway down.

### 7. Other movement is plain CSS
Durations and curves are constants shared by all components. Only `transform` and `opacity` are animated, which phones
do without effort. The points use a small hook, and screen readers get the final figure only once.

A global rule for `prefers-reduced-motion` turns everything off, page changes included, and the hook skips the count.

### 8. Pencil strokes stay on maps
Strokes that draw themselves appear on the home page, next to the photograph and not across the soldiers, and as the
lines of the company diagram. Never over a unit.

### 9. The German emblem
`german.svg` is drawn for the project: a black cross with white edges on field grey, in the proportions of the flags it
sits next to. The JPG is deleted from the published files; it remains in the git history.

### 10. Photographs
The home page uses one of the large ones. The profile limits the size of the photograph to its real width, so that small
ones are not blurred, and fills the rest with the map.

## Risks / Trade-offs

- [The browser tests could meet moving elements] → Playwright waits for them to settle; one test runs with less motion.
- [A theme change touches every page] → Screenshots of all of them, on both sizes, before and after each group.
- [Fonts add weight] → About five files of the Latin subset; text shows at once with a system font until they arrive.
- [Red for actions and errors] → Errors always carry an icon and a text.

## Migration Plan

1. Work on `feature/operations-map-style`, one commit per group. Each group leaves the application usable.
2. Merge into `develop` when the owner approves the result.
3. To go back, revert the merge: neither data nor saved armies change.
