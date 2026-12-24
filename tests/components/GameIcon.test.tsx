/**
 * The icons of the game: each meaning has its own, and none is read aloud.
 */
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import GameIcon, { gameIcons, type GameIconId } from '../../src/components/symbols/GameIcon';

const ids = Object.keys(gameIcons) as GameIconId[];

describe('GameIcon', () => {
  it('has a different drawing for each meaning', () => {
    const drawings = new Map<string, string>();
    // The pace of who shoots is its movement.
    for (const id of ids.filter((id) => id !== 'pace')) {
      const { innerHTML } = render(<GameIcon icon={id} />).container.querySelector('g')!;
      expect(drawings.get(innerHTML), id).toBeUndefined();
      drawings.set(innerHTML, id);
    }
  });

  it('is transparent, takes the colour of the text and is hidden from screen readers', () => {
    for (const id of ids) {
      const svg = render(<GameIcon icon={id} />).container.querySelector('svg')!;
      expect(svg).toHaveAttribute('aria-hidden', 'true');
      for (const attribute of ['fill', 'stroke']) {
        for (const shape of svg.querySelectorAll(`[${attribute}]`)) expect(['none', 'currentColor'], id).toContain(shape.getAttribute(attribute));
      }
    }
  });
});
