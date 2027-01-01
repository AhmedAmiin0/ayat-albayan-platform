import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RowMenu } from '@ab/web-kit/components/ui/overlay/RowMenu';

const ITEMS = [
  { id: 'edit', label: 'تعديل', onSelect: vi.fn() },
  { id: 'del', label: 'حذف', onSelect: vi.fn(), danger: true },
];

function openIn(rect: Partial<DOMRect>) {
  render(
    <div data-testid="clip" className="overflow-x-auto">
      <RowMenu label="إجراءات" items={ITEMS} />
    </div>,
  );
  const button = screen.getByRole('button', { name: 'إجراءات' });
  vi.spyOn(button, 'getBoundingClientRect').mockReturnValue({
    ...{ top: 100, bottom: 144, left: 20, right: 64, width: 44, height: 44, x: 20, y: 100 },
    ...rect,
    toJSON: () => ({}),
  });
  fireEvent.click(button);
  return screen.getByRole('menu');
}

describe('RowMenu placement', () => {
  afterEach(() => vi.restoreAllMocks());

  it('fixed to the viewport under its button, so the table’s overflow box cannot clip it', () => {
    const menu = openIn({});
    expect(menu.style.position).toBe('fixed');
    expect(menu.style.top).toBe('148px');
  });

  it('on the last row near the screen’s bottom it opens upward, so the danger item shows', () => {
    const bottom = window.innerHeight - 10;
    const menu = openIn({ top: bottom - 44, bottom });
    expect(menu.style.top).toBe('');
    expect(menu.style.bottom).toBe(`${String(window.innerHeight - (bottom - 44) + 4)}px`);
  });

  it('a scroll closes it, since a fixed menu would drift from its row', () => {
    openIn({});
    fireEvent.scroll(window);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('a press inside the menu still picks the item instead of closing it first', () => {
    openIn({});
    const item = screen.getByRole('menuitem', { name: 'تعديل' });
    fireEvent.pointerDown(item);
    fireEvent.click(item);
    expect(ITEMS[0]?.onSelect).toHaveBeenCalledTimes(1);
  });
});
