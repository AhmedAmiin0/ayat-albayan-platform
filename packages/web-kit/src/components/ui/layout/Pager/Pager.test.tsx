import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { pageList } from '@ab/web-kit/components/ui/layout/page-list';
import { Pager } from './Pager';

describe('pageList', () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [1, 8, [1, 2, 3, 'gap', 8]],
    [5, 8, [1, 'gap', 4, 5, 6, 7, 8]],
    [4, 9, [1, 2, 3, 4, 5, 'gap', 9]],
    [8, 8, [1, 'gap', 6, 7, 8]],
  ] as const)('page %i of %i', (page, pages, out) => {
    expect(pageList(page, pages)).toEqual(out);
  });
});

describe('Pager', () => {
  it('shows the count, the current page in the rosette, and steps', () => {
    const onPage = vi.fn();
    render(<Pager page={1} total={64} pageSize={8} onPage={onPage} />);
    expect(screen.getByText('عرض 8 من 64')).toBeTruthy();
    const current = screen.getByRole('button', { name: '1' });
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('button', { name: t.common.prevPage })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: t.common.nextPage }));
    fireEvent.click(screen.getByRole('button', { name: '8' }));
    expect(onPage.mock.calls).toEqual([[2], [8]]);
  });

  it('the current-page rosette is no taller than the 36px desktop page button', () => {
    render(<Pager page={2} total={64} pageSize={8} onPage={() => undefined} />);
    const current = screen.getByRole('button', { name: '2' });
    const rosette = current.querySelector('span');
    expect(current.className).toContain('sm:h-9');
    expect(rosette?.className).toContain('size-9');
    expect(rosette?.className).not.toContain('size-10');
  });

  it('one page: the count line keeps room under it, so its glyphs stay inside the frame', () => {
    render(<Pager page={1} total={3} pageSize={25} onPage={() => undefined} />);
    const nav = screen.getByRole('navigation', { name: t.common.pages });
    expect(nav.className).toContain('pb-1');
  });

  it('counts the short last page', () => {
    render(<Pager page={3} total={45} pageSize={20} onPage={() => undefined} />);
    expect(screen.getByText('عرض 5 من 45')).toBeTruthy();
    expect(screen.getByRole('button', { name: t.common.nextPage })).toHaveProperty('disabled', true);
  });

  it('one page: count only; empty list: nothing', () => {
    const { container, rerender } = render(
      <Pager page={1} total={3} pageSize={25} onPage={() => undefined} />,
    );
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<Pager page={1} total={0} pageSize={25} onPage={() => undefined} />);
    expect(container.textContent).toBe('');
  });
  it('a middle page: the previous step and one gap on each side', () => {
    const onPage = vi.fn();
    const { container } = render(<Pager page={5} total={200} pageSize={10} onPage={onPage} />);
    expect(container.querySelectorAll('li[aria-hidden="true"]')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: t.common.prevPage }));
    expect(onPage).toHaveBeenCalledWith(4);
  });

  it('a page past the end shows none of the total', () => {
    render(<Pager page={9} total={45} pageSize={20} onPage={() => undefined} />);
    expect(screen.getByText('عرض 0 من 45')).toBeTruthy();
  });

  it('a page past the last (its last row was moved away) goes to the last page', () => {
    const onPage = vi.fn();
    render(<Pager page={3} total={40} pageSize={20} onPage={onPage} />);
    expect(onPage).toHaveBeenCalledWith(2);
  });

  it('an empty list or a page in range stays where it is', () => {
    const onPage = vi.fn();
    render(<Pager page={2} total={40} pageSize={20} onPage={onPage} />);
    render(<Pager page={3} total={0} pageSize={20} onPage={onPage} />);
    expect(onPage).not.toHaveBeenCalled();
  });
});
