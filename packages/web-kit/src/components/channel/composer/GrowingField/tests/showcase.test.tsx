import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { GrowingFieldShowcase } from '@ab/web-kit/components/channel/composer/GrowingField/GrowingField.showcase';

it('draws the empty, long, invalid and disabled fields in every direction and theme', () => {
  render(<GrowingFieldShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const boxes = within(frame).getAllByRole('textbox');
    expect(boxes).toHaveLength(4);
    expect(boxes.every((b) => b.className.includes('min-h-11'))).toBe(true);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
    expect(frame.getAttribute('data-theme')).toBe(key.slice(4));
  }
});
