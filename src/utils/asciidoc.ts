import Asciidoctor from '@asciidoctor/core';
import type { TFunction } from 'i18next';

const asciidoctor = Asciidoctor();

// Mark links whose href is an internal absolute path (/...) so that the
// useRouterLinks hook can intercept them via event delegation.
asciidoctor.Extensions.register(function () {
  this.postprocessor(function () {
    this.process(function (_doc, output) {
      return output.replace(
        /<a ([^>]*)href="(\/[^"]+)"([^>]*)>/g,
        '<a $1href="$2"$3 data-router-link="true">',
      );
    });
  });
});

/** A heading of a text that can be linked: 2 for a section, 3 for a subsection. */
export interface TextSection {
  id: string;
  title: string;
  level: 2 | 3;
}

/** The sections of a converted text. */
export function sectionsOf(html: string): TextSection[] {
  const headings = new DOMParser().parseFromString(html, 'text/html').querySelectorAll('h2[id], h3[id]');
  return Array.from(headings, ({ id, textContent, tagName }) => ({
    id,
    title: textContent?.trim() ?? '',
    level: tagName === 'H2' ? 2 : 3,
  }));
}

/**
 * Converts an AsciiDoc source string to an HTML string using the official
 * Asciidoctor.js library. Safe mode is used to restrict potentially dangerous
 * macros; content is expected to be author-controlled static files.
 */
export function convertToHtml(source: string, t: TFunction): string {
  // Labels that Asciidoctor writes itself, in English by default. A document can still set its own.
  const labels = Object.fromEntries(
    ['note-caption', 'tip-caption', 'important-caption', 'caution-caption', 'warning-caption']
      .map((name) => [name, `${t(`common.asciidoc.${name}`)}@`]),
  );
  return asciidoctor.convert(source, {
    safe: 'safe',
    // Without the icon font, which the application does not have, the labels are written.
    // The page shows its own list of sections, so the one of the documents is turned off.
    attributes: { showtitle: true, 'icons!': '', 'toc!': '', ...labels },
  }) as string;
}

/**
 * MUI `sx`-compatible styles for rendering Asciidoctor HTML output.
 * Targets the standard class names and elements produced by Asciidoctor.
 */
export const asciidocSx = {
  color: 'text.primary',
  overflowWrap: 'break-word',
  fontSize: { xs: '1.06rem', sm: '1.12rem' },
  lineHeight: 1.75,
  // ── Headings ───────────────────────────────────────────────────────────────
  // h1 = document title (= in AsciiDoc)
  '& h1, & h2, & h3': { overflowWrap: 'anywhere' },
  // Room for what stays at the top: the header and, on narrow screens, the reading bar.
  '& h2, & h3, & h4, & h5': { scrollMarginTop: { xs: 132, lg: 84 } },
  // About 75 characters per line: `ch` is the width of a zero, wider than most letters. Tables use the whole panel.
  '& .paragraph, & .ulist, & .olist, & .dlist, & .admonitionblock, & .listingblock, & .literalblock': { maxWidth: '61ch' },
  '& h1': { typography: 'h1', mt: 0, mb: 2.5 },
  // h2 = top-level section (==): strong visual break between major rule sections
  '& h2': { typography: 'h2', fontSize: { sm: '2rem' }, mt: 5, mb: 1.75, pt: 2, borderTop: '3px solid', borderTopColor: 'secondary.main' },
  // h3 = subsection (===)
  '& h3': { typography: 'h3', mt: 3.5, mb: 1.25, color: 'secondary.main' },
  '& h4': { typography: 'h4', mt: 2.5, mb: 0.9 },
  '& h5, & h6': { fontSize: '1rem', fontWeight: 600, mt: 1.75, mb: 0.75, color: 'text.secondary' },
  '& p': { mb: 1.75, lineHeight: 1.8 },
  '& ul, & ol': { pl: 3, mb: 2 },
  '& li': { mb: 0.65, lineHeight: 1.7 },
  '& a': { color: 'info.main', textDecorationColor: 'currentColor', '&:hover': { opacity: 0.85 } },
  '& strong': { fontWeight: 700 },
  '& em': { fontStyle: 'italic' },
  '& .underline': { textDecoration: 'underline' },
  '& .line-through': { textDecoration: 'line-through' },
  '& code': {
    fontFamily: 'monospace',
    fontSize: '0.92em',
    color: 'text.primary',
    bgcolor: 'action.selected',
    px: 0.5,
    py: 0.25,
    borderRadius: 0.5,
  },
  '& pre': {
    bgcolor: 'background.default',
    border: 1,
    borderColor: 'divider',
    borderRadius: 1,
    p: 2,
    mb: 2,
    overflow: 'auto',
    fontFamily: 'monospace',
    fontSize: '0.98rem',
    '& code': { bgcolor: 'transparent', px: 0, py: 0 },
  },
  // Wide tables scroll on their own on a phone.
  '& table.tableblock': { display: { xs: 'block', md: 'table' }, overflowX: 'auto' },
  '& table': { borderCollapse: 'collapse', width: '100%', mb: 2.5, fontSize: '0.98rem' },
  '& td, & th': { border: 1, borderColor: 'divider', p: '8px 12px', verticalAlign: 'top' },
  // Asciidoctor writes the text of each cell as a paragraph.
  '& td p': { my: 0 },
  '& td p + p, & td .paragraph + *': { mt: 1 },
  '& th': { fontWeight: 700, bgcolor: 'background.default' },
  '& tr:nth-of-type(even) td': { bgcolor: 'action.hover' },
  '& hr': { borderColor: 'divider', my: 2 },
  // ── Admonition blocks ──────────────────────────────────────────────────────
  // Base: reset the inner <table> so generic table rules don't interfere,
  // then style icon + content cells.
  '& .admonitionblock': {
    mb: 2,
    borderRadius: 0.5,
    overflow: 'hidden',
    border: '1px solid',
    borderColor: 'divider',
    bgcolor: 'background.default',
    '& table:not(.tableblock)': { width: '100%', mb: 0, fontSize: 'inherit' },
    '& td.icon, & td.content': { border: 0, verticalAlign: 'middle' },
    '& table:not(.tableblock) tr:nth-of-type(even) td': { bgcolor: 'transparent' },
    '& td.icon': {
      fontWeight: 700,
      whiteSpace: 'nowrap',
      width: '1%',
      px: 2,
      py: 1.5,
      fontSize: '0.88rem',
    },
    '& td.content': {
      px: 2,
      py: 1.5,
      '& p:last-child': { mb: 0 },
    },
  },
  '& .admonitionblock.note': {
    borderColor: 'info.main',
    '& td.icon': { color: 'info.main' },
  },
  '& .admonitionblock.tip': {
    borderColor: 'success.main',
    '& td.icon': { color: 'success.main' },
  },
  '& .admonitionblock.important': {
    borderColor: 'warning.main',
    '& td.icon': { color: 'warning.main' },
  },
  '& .admonitionblock.caution': {
    borderColor: 'warning.dark',
    '& td.icon': { color: 'warning.dark' },
  },
  '& .admonitionblock.warning': {
    borderColor: 'error.main',
    '& td.icon': { color: 'error.main' },
  },
  '& .sect1': { mb: 3 },
  '& .sect2': { mb: 2 },
} as const;
