import { fireEvent, render, screen, within } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { describe, expect, it, vi } from 'vitest';
import { GROUP_IDS, groupLabel } from '@/features/platform/settings/values/lib/value-groups-view';
import { GroupNav } from '@/features/platform/settings/values/GroupNav';

const v = t.settingsValues;
const counts = Object.fromEntries(GROUP_IDS.map((id) => [id, 2]));
const tabNamed = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

describe('GroupNav (kit vertical tabs)', () => {
  it('is a named navigation holding one tablist with the current group selected', () => {
    render(<GroupNav current="reports" counts={counts} onPick={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: v.groupsNav });
    expect(within(nav).getByRole('tablist', { name: v.groupsNav })).toBeTruthy();
    expect(tabNamed(groupLabel('reports')).getAttribute('aria-selected')).toBe('true');
    expect(within(nav).queryByRole('button')).toBeNull();
  });

  it('a click picks the group', () => {
    const onPick = vi.fn();
    render(<GroupNav current="reports" counts={counts} onPick={onPick} />);
    fireEvent.click(tabNamed(groupLabel('schedule')));
    expect(onPick).toHaveBeenCalledWith('schedule');
  });

  it('while searching «all» is selected and choosing it again picks nothing', () => {
    const onPick = vi.fn();
    render(<GroupNav current={null} counts={counts} allCount={3} onPick={onPick} />);
    const all = tabNamed(v.all);
    expect(all.getAttribute('aria-selected')).toBe('true');
    fireEvent.click(all);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('arrow keys move along the reading direction and pick the next group', () => {
    const onPick = vi.fn();
    render(
      <div dir="rtl">
        <GroupNav current={GROUP_IDS[0] ?? 'schedule'} counts={counts} onPick={onPick} />
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowDown' });
    expect(onPick).toHaveBeenCalledWith(GROUP_IDS[1]);
  });
});
