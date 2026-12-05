import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('shows the title as a heading with a decorative rhombus', () => {
    const { container } = render(<EmptyState title="لا طلاب" />);
    expect(screen.getByRole('heading', { level: 2, name: 'لا طلاب' })).toBeTruthy();
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws no sentence when there are no children', () => {
    const { container } = render(<EmptyState title="لا طلاب" />);
    expect(container.querySelector('p')).toBeNull();
  });

  it('shows the sentence, the action and the caller class', () => {
    const { container } = render(
      <EmptyState title="لا طلاب" action={<span>إضافة</span>} className="extra">
        أضف أول طالب
      </EmptyState>,
    );
    expect(screen.getByText('أضف أول طالب').tagName).toBe('P');
    expect(screen.getByText('إضافة')).toBeTruthy();
    expect(container.firstElementChild?.className).toContain('extra');
  });
});
