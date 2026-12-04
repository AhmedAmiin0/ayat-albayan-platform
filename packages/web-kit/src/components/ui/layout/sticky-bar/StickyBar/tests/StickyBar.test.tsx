import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StickyBar } from '@ab/web-kit/components/ui/layout/sticky-bar/StickyBar';

function bar() {
  return screen.getByTestId('bar');
}

describe('StickyBar', () => {
  it('pins to the bottom of the one scroll area on the page surface by default', () => {
    render(
      <StickyBar>
        <span data-testid="bar-child">save</span>
      </StickyBar>,
    );
    const el = screen.getByTestId('bar-child').parentElement;
    for (const cls of ['sticky', 'bottom-0', 'z-10', 'border-t', 'bg-page']) {
      expect(el?.classList.contains(cls)).toBe(true);
    }
  });

  it('takes the card surface inside a card or a dialog', () => {
    render(
      <StickyBar surface="card">
        <span data-testid="c">save</span>
      </StickyBar>,
    );
    const el = screen.getByTestId('c').parentElement;
    expect(el?.classList.contains('bg-card')).toBe(true);
    expect(el?.classList.contains('bg-page')).toBe(false);
  });

  it('never becomes a scroll area of its own', () => {
    render(
      <StickyBar>
        <span data-testid="s">save</span>
      </StickyBar>,
    );
    expect(screen.getByTestId('s').parentElement?.className).not.toMatch(/overflow|max-h-/);
  });

  it('is a named group when given a label, and a plain box without one', () => {
    const { rerender } = render(
      <StickyBar label="إرسال التقرير">
        <span>a</span>
      </StickyBar>,
    );
    expect(screen.getByRole('group', { name: 'إرسال التقرير' })).toBeTruthy();
    rerender(
      <StickyBar>
        <span data-testid="bar">a</span>
      </StickyBar>,
    );
    expect(screen.queryByRole('group')).toBeNull();
    expect(bar().parentElement?.getAttribute('role')).toBeNull();
  });

  it('adds the caller layout classes', () => {
    render(
      <StickyBar className="mt-4">
        <span data-testid="m">a</span>
      </StickyBar>,
    );
    expect(screen.getByTestId('m').parentElement?.classList.contains('mt-4')).toBe(true);
  });
});
