import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SectionHeader } from './SectionHeader';

describe('SectionHeader', () => {
  it('heads a section at the asked level with its action at the end', () => {
    render(<SectionHeader title="الأبناء" id="kids" level={3} action={<a href="/x">all</a>} />);
    const heading = screen.getByRole('heading', { level: 3, name: 'الأبناء' });
    expect(heading.id).toBe('kids');
    expect(screen.getByRole('link', { name: 'all' }).getAttribute('href')).toBe('/x');
  });

  it('defaults to h2', () => {
    render(<SectionHeader title="الأسبوع" />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('الأسبوع');
  });
});
