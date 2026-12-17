import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { InlineConfirmShowcase } from '@ab/web-kit/components/ui/feedback/InlineConfirm/InlineConfirm.showcase';

it('draws every state in every direction and theme', () => {
  render(<InlineConfirmShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    expect(within(frame).getAllByRole('group')).toHaveLength(3);
    expect(frame.getAttribute('dir')).toBe(key.slice(0, 3));
  }
});
