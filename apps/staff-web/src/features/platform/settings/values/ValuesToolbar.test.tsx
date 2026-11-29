import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ValuesToolbar, type ValuesToolbarProps } from './ValuesToolbar';

const v = t.settingsValues;

function renderToolbar(over: Partial<ValuesToolbarProps> = {}) {
  const onFilter = vi.fn();
  const props: ValuesToolbarProps = {
    q: '',
    onQ: vi.fn(),
    onFilter,
    phone: false,
    counts: { modified: 3, public: 5 },
    ...over,
  };
  render(<ValuesToolbar {...props} />);
  const group = () => screen.getByRole('group', { name: v.filters });
  const segment = (name: string) => within(group()).getByRole('button', { name: new RegExp(name) });
  return { onFilter, segment };
}

describe('ValuesToolbar filter is the kit segmented control (UX-R2-93)', () => {
  it('«الكل», then the two filters with their counts; none picked reads «الكل»', () => {
    const { segment } = renderToolbar();
    expect(segment(v.all).getAttribute('aria-pressed')).toBe('true');
    expect(segment(v.filterModified).textContent).toBe(`${v.filterModified}3`);
    expect(segment(v.filterPublic).textContent).toBe(`${v.filterPublic}5`);
  });

  it('a filter is picked; «الكل» clears it', () => {
    const { onFilter, segment } = renderToolbar({ filter: 'modified' });
    expect(segment(v.filterModified).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(segment(v.filterPublic));
    expect(onFilter).toHaveBeenLastCalledWith('public');
    fireEvent.click(segment(v.all));
    expect(onFilter).toHaveBeenLastCalledWith(undefined);
  });

  it('pressing the picked filter again clears it, as before', () => {
    const { onFilter, segment } = renderToolbar({ filter: 'public' });
    fireEvent.click(segment(v.filterPublic));
    expect(onFilter).toHaveBeenLastCalledWith(undefined);
  });

  it('phones keep the search only', () => {
    renderToolbar({ phone: true });
    expect(screen.queryByRole('group', { name: v.filters })).toBeNull();
    expect(screen.getByLabelText(v.searchLabel)).toBeTruthy();
  });

  it('the search box width is a size token', () => {
    renderToolbar();
    const box = screen.getByLabelText(v.searchLabel).closest('div.min-w-0');
    expect(box?.className.includes('[')).toBe(false);
  });
});
