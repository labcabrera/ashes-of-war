import { existsSync } from 'node:fs';
import { getContrastRatio, getLuminance, type Theme } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';
import factionsData from '../src/data/factions/factions.json';
import type { FactionId } from '../src/domain/types';
import { DEFAULT_THEME, THEME_IDS, themes } from '../src/theme';
import { factionFlagUrl } from '../src/utils/images';

const signalsOf = ({ palette }: Theme) => [palette.primary, palette.info, palette.error, palette.warning, palette.success].map(({ main }) => main);

describe.each(THEME_IDS)('colours of the %s theme', (id) => {
  const { palette, colours, slotStyles } = themes[id];
  const backgrounds = [colours.ground, colours.panel, colours.raised, ...Object.values(slotStyles).map(({ bgcolor }) => bgcolor)];

  it.each(Object.entries({
    text: palette.text.primary,
    secondary: palette.text.secondary,
    main: palette.primary.main,
    headings: palette.secondary.main,
    links: palette.info.main,
    warning: palette.warning.main,
    success: palette.success.main,
  }))('%s is readable on every background', (_name, colour) => {
    for (const background of backgrounds) expect(getContrastRatio(colour, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(['primary', 'secondary', 'info', 'error', 'warning', 'success'] as const)('text over %s is readable', (name) => {
    const { main, dark, contrastText } = palette[name];
    expect(getContrastRatio(main, contrastText)).toBeGreaterThanOrEqual(4.5);
    expect(getContrastRatio(dark, contrastText)).toBeGreaterThanOrEqual(4.5);
  });

  it('the edges of the controls and the focus can be seen', () => {
    for (const colour of [colours.edge, colours.blue]) {
      for (const background of backgrounds) expect(getContrastRatio(colour, background)).toBeGreaterThanOrEqual(3);
    }
  });

  it('hills are seen, but stay behind the grid and everything over them', () => {
    const contrast = getContrastRatio(colours.relief, colours.panel);
    expect(contrast).toBeGreaterThanOrEqual(1.3);
    expect(contrast).toBeLessThan(getContrastRatio(colours.line, colours.panel));
    for (const colour of [colours.sand, colours.blue, palette.warning.main]) expect(getContrastRatio(colour, colours.relief)).toBeGreaterThanOrEqual(4.5);
  });

  it('is darker than the look before the themes', () => {
    expect(getLuminance(colours.ground)).toBeLessThan(getLuminance('#1b211a'));
    expect(getLuminance(colours.panel)).toBeLessThan(getLuminance('#283025'));
  });

  it('keeps the meaning of the colours', () => {
    expect(signalsOf(themes[id])).toEqual(signalsOf(themes[DEFAULT_THEME]));
  });
});

describe('emblems', () => {
  it.each(factionsData.factions.map(({ id }) => id as FactionId))('%s has one', (faction) => {
    expect(existsSync(`public${factionFlagUrl(faction)}`)).toBe(true);
  });

  it('Germany is not shown with its flag', () => {
    expect(factionFlagUrl('german')).toMatch(/\.svg$/);
    expect(existsSync('public/images/factions/german.jpg')).toBe(false);
  });
});
