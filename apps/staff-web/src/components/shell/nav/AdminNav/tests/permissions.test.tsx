import type { Permission } from '@ab/catalog';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { pagePermission } from '@/features/people/auth/admin-access';
import { t } from '@ab/web-kit';
import { AdminNav, visibleGroups } from '@/components/shell/nav/AdminNav/AdminNav';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const only = (...held: Permission[]) => (p: Permission) => held.includes(p);

describe('AdminNav — dynamic roles', () => {
  it('shows only the items whose permission the user holds («محاسب»: المدفوعات, not الطلاب)', () => {
    render(<AdminNav can={only('payments.read')} />);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link', { name: t.payments.title })).toBeTruthy();
    expect(screen.queryByRole('link', { name: t.nav.students })).toBeNull();
  });

  it('drops groups left empty and keeps the order of the rest', () => {
    const groups = visibleGroups(only('students.read', 'expenses.read', 'roles.manage'));
    expect(groups.map((g) => g.map((i) => i.key))).toEqual([['students'], ['expenses'], ['roles']]);
  });

  it('shows everything to the system admin (default)', () => {
    expect(visibleGroups(() => true).flat()).toHaveLength(25);
  });

  it('«الأسعار» (price versions) is for pricing.manage; sales keep only the calculator', () => {
    render(<AdminNav can={only('pricing.read')} />);
    expect(screen.getByRole('link', { name: t.pricing.title })).toBeTruthy();
    expect(screen.queryByRole('link', { name: t.priceVersions.nav })).toBeNull();
  });

  it('«مكتبة الحلقات» shows only with books.manage', () => {
    render(<AdminNav can={only('lessons.read')} />);
    expect(screen.queryByRole('link', { name: t.bookLibrary.nav })).toBeNull();
    expect(visibleGroups(only('books.manage')).flat().map((i) => i.to)).toEqual([
      '/admin/lesson-books',
    ]);
  });

  it('gives every item the same permission the /admin route guard checks for its page', () => {
    for (const item of visibleGroups(() => true).flat())
      expect([item.to, item.permission]).toEqual([item.to, pagePermission(item.to)]);
  });
});
