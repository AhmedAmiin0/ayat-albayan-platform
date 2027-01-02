import { permissionGroups, type Permission } from '@ab/catalog';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { PermissionMatrix } from './PermissionMatrix';

const group = permissionGroups().find((g) => g.keys.length > 1);
if (!group) throw new Error('a permission area with two keys');
const areas: Record<string, string> = t.permissions.areas;
const selectAll = () =>
  screen.getByLabelText<HTMLInputElement>(
    `${t.permissions.page.selectAll}: ${areas[group.area] ?? group.area}`,
  );

function show(value: readonly Permission[]) {
  const presses = { onToggle: vi.fn(), onToggleGroup: vi.fn() };
  return <PermissionMatrix groups={permissionGroups()} value={value} {...presses} />;
}

describe('PermissionMatrix «تحديد الكل»', () => {
  it('is indeterminate while only part of the area is held, and follows the value', () => {
    const view = render(show(group.keys.slice(0, 1)));
    expect(selectAll().indeterminate).toBe(true);
    expect(selectAll().checked).toBe(false);
    view.rerender(show(group.keys));
    expect(selectAll().indeterminate).toBe(false);
    expect(selectAll().checked).toBe(true);
    view.rerender(show([]));
    expect(selectAll().indeterminate).toBe(false);
    expect(selectAll().checked).toBe(false);
  });
});

describe('PermissionMatrix: the lesson books keys (docs/74)', () => {
  it('lists books.manage and books.upload_own under the classroom area', () => {
    render(show([]));
    const classroom = screen.getByRole('group', { name: areas.classroom });
    const items: Record<string, string> = t.permissions.items;
    for (const key of ['books.manage', 'books.upload_own'])
      expect(within(classroom).getByRole('checkbox', { name: items[key] })).toBeTruthy();
  });
});
