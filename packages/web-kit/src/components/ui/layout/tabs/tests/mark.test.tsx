import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Tabs } from '@ab/web-kit/components/ui/layout/tabs/Tabs';

const noop = () => undefined;

describe('Tabs with a status mark', () => {
  it('draws the mark before the label, hidden from screen readers, in its tone', () => {
    const tabs = [
      {
        value: 'new',
        label: t.enums.leadStatus.new,
        count: 3,
        mark: { tone: 'act', glyph: 'hollow' },
      },
      { value: 'lost', label: t.enums.leadStatus.lost },
    ] as const;
    render(<Tabs label={t.leads.status} tabs={[...tabs]} value="new" onChange={noop} />);
    const tab = screen.getByRole('tab', { name: `${t.enums.leadStatus.new}3` });
    const glyph = tab.querySelector('[data-glyph]');
    expect(glyph?.getAttribute('data-glyph')).toBe('hollow');
    expect(glyph?.getAttribute('aria-hidden')).toBe('true');
    expect(glyph?.closest('[data-tone]')?.getAttribute('data-tone')).toBe('act');
    expect(tab.firstElementChild).toBe(glyph?.closest('[data-tone]'));
    expect(
      screen.getByRole('tab', { name: t.enums.leadStatus.lost }).querySelector('[data-glyph]'),
    ).toBeNull();
  });
});
