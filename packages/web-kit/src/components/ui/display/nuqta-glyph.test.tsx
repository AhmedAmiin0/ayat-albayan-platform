import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GradePips, NuqtaGlyph } from './nuqta-glyph';

const paths = (ui: React.ReactElement) => render(ui).container.querySelectorAll('path');

describe('NuqtaGlyph', () => {
  it('fill is one filled rhombus', () => {
    const drawn = paths(<NuqtaGlyph shape="fill" />);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]?.getAttribute('fill')).toBe('currentColor');
  });

  it('hollow is one outlined rhombus', () => {
    const drawn = paths(<NuqtaGlyph shape="hollow" />);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]?.getAttribute('fill')).toBe('none');
  });

  it('half adds the lower half, struck adds the stroke', () => {
    expect(paths(<NuqtaGlyph shape="half" />)).toHaveLength(2);
    const struck = paths(<NuqtaGlyph shape="struck" />);
    expect(struck).toHaveLength(2);
    expect(struck[1]?.getAttribute('stroke-linecap')).toBe('round');
  });

  it('names its shape and stays out of the accessibility tree', () => {
    const svg = render(<NuqtaGlyph shape="half" className="extra" />).container.querySelector(
      'svg',
    );
    expect(svg?.dataset.glyph).toBe('half');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('class')).toContain('extra');
  });
});

describe('GradePips', () => {
  it('fills the first pips and leaves the rest hollow', () => {
    const { container } = render(<GradePips pips={3} />);
    const shapes = [...container.querySelectorAll('svg')].map((svg) => svg.dataset.glyph);
    expect(shapes).toEqual(['fill', 'fill', 'fill', 'hollow', 'hollow']);
  });
});
