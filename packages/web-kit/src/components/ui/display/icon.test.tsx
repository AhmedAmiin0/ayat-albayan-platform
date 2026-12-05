import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Icon } from './icon';

const svg = (ui: React.ReactElement) => render(ui).container.querySelector('svg');

describe('Icon', () => {
  it('is decorative, out of the tab order', () => {
    const drawn = svg(<Icon name="search" />);
    expect(drawn?.getAttribute('aria-hidden')).toBe('true');
    expect(drawn?.getAttribute('focusable')).toBe('false');
    expect(drawn?.querySelector('path')?.getAttribute('d')).toBeTruthy();
  });

  it('draws «more» with a heavier stroke than the rest', () => {
    expect(svg(<Icon name="more" />)?.getAttribute('stroke-width')).toBe('2.2');
    expect(svg(<Icon name="plus" />)?.getAttribute('stroke-width')).toBe('1.6');
  });

  it('passes the caller class and svg props through', () => {
    const drawn = svg(<Icon name="check" className="extra" data-testid="tick" />);
    expect(drawn?.getAttribute('class')).toContain('extra');
    expect(drawn?.getAttribute('data-testid')).toBe('tick');
  });
});
