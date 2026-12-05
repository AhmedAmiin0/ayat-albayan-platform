import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Rosette } from './Rosette';

describe('Rosette', () => {
  it('holds only the number, over a decorative ring', () => {
    const { container } = render(<Rosette value={7} className="extra" />);
    const box = container.firstElementChild;
    expect(box?.textContent).toBe('7');
    expect(box?.className).toContain('extra');
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });
});
