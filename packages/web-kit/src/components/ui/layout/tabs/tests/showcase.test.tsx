import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { TabsShowcase } from '@ab/web-kit/components/ui/layout/tabs/Tabs/Tabs.showcase';

it('shows the stage tabs with a mark and an isolated label on each, in each direction and theme', () => {
  render(<TabsShowcase />);
  for (const key of ['rtl-light', 'rtl-dark', 'ltr-light', 'ltr-dark']) {
    const frame = screen.getByRole('region', { name: key });
    const tabs = within(frame).getAllByRole('tab');
    expect(tabs).toHaveLength(4);
    for (const tab of tabs) expect(tab.querySelector('[data-glyph]')).not.toBeNull();
    for (const tab of tabs) expect(tab.querySelector('bdi')).not.toBeNull();
  }
  expect(screen.getByRole('region', { name: 'ltr-dark' }).getAttribute('dir')).toBe('ltr');
});
