import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Cartouche } from './Cartouche';

describe('Cartouche (the screen title)', () => {
  it('is the h1 by default', () => {
    render(<Cartouche>الطلاب</Cartouche>);
    expect(screen.getByRole('heading', { level: 1, name: 'الطلاب' })).toBeTruthy();
  });

  it('can be an h2 and keeps the caller class', () => {
    render(
      <Cartouche as="h2" className="extra">
        ملف الطالب
      </Cartouche>,
    );
    const heading = screen.getByRole('heading', { level: 2, name: 'ملف الطالب' });
    expect(heading.className).toContain('extra');
    expect(heading.className).toContain('font-bold');
  });
});
