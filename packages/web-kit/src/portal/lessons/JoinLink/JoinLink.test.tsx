import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { JoinLink } from './JoinLink';

const MEET = 'https://meet.google.com/abc-defg-hij';

describe('JoinLink (the lesson’s way in as one large link)', () => {
  it('a new tab without the opener, named «ادخل الحلقة» and announcing the new tab', () => {
    render(<JoinLink href={MEET} />);
    const link = screen.getByRole('link', { name: new RegExp(`^${t.portal.join}`) });
    expect(link.getAttribute('href')).toBe(MEET);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.textContent).toContain(t.portal.joinLink.newTab);
    expect(link.className).toContain('min-h-12');
  });

  it('takes another label', () => {
    render(<JoinLink href={MEET} label="x" />);
    expect(screen.getByRole('link').textContent).toMatch(/^x/);
  });
});
