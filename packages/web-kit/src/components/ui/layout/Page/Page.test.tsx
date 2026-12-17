import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Page, PageHead, jadwalClass } from './Page';

describe('Page', () => {
  it('is the framed work card, flat on phones, with the caller class and props', () => {
    render(
      <Page className="extra" aria-label="الطلاب">
        محتوى
      </Page>,
    );
    const page = screen.getByLabelText('الطلاب');
    expect(page.textContent).toBe('محتوى');
    expect(page.className).toContain(jadwalClass);
    expect(page.className).toContain('@container');
    expect(page.className).toContain('max-sm:border-0');
    expect(page.className).toContain('extra');
  });
});

describe('PageHead', () => {
  it('marks the title row and keeps the caller class and props', () => {
    render(<PageHead className="extra" data-testid="head" />);
    const head = screen.getByTestId('head');
    expect(head.hasAttribute('data-page-head')).toBe(true);
    expect(head.className).toContain('flex-wrap');
    expect(head.className).toContain('extra');
  });
});
