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

/** An entry of a text that is shown on its own. */
export interface TextRule {
  title: string;
  /** Empty when nothing of it is finished. */
  html: string;
}

/** The content of a section, without its heading or what is marked as TODO. */
export function ruleOf(html: string, id: string): TextRule | undefined {
  const heading = new DOMParser().parseFromString(html, 'text/html').getElementById(id);
  const section = heading?.parentElement;
  if (!heading || !section || !/^H[2-4]$/.test(heading.tagName)) return undefined;
  heading.remove();
  for (const block of section.querySelectorAll('p, li, tr, .admonitionblock')) {
    if (/\bTODO\b/.test(block.textContent ?? '')) block.remove();
  }
  const isFinished = Boolean(section.textContent?.trim());
  return { title: heading.textContent?.trim() ?? '', html: isFinished ? section.innerHTML : '' };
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
