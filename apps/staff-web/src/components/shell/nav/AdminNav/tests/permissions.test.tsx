import type { Permission } from '@ab/catalog';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { pagePermission } from '@/features/people/auth/admin-access';
import { contactsNavCan } from '@/features/messaging/contacts';
import { hrNavCan } from '@/features/people/staff';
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
    expect(visibleGroups(() => true).flat()).toHaveLength(27);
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

  it('«الموظفون» shows with either of its rights, after the roles and users', () => {
    for (const key of ['staff.read', 'staff.papers'] as const)
      expect(visibleGroups(only(key)).flat().map((i) => i.to)).toEqual(['/admin/staff']);
    expect(visibleGroups(() => true).at(-1)?.map((i) => i.key).slice(-3)).toEqual([
      'roles',
      'users',
      'staff',
    ]);
  });

  it('«الموظفون» is absent while the staff file is off, whatever the rights; the rest stays', () => {
    const keysWhile = (on: boolean) =>
      visibleGroups(hrNavCan(() => true, on)).flat().map((i) => i.key);
    expect(keysWhile(true)).toContain('staff');
    expect(keysWhile(false)).toEqual(keysWhile(true).filter((key) => key !== 'staff'));
    expect(visibleGroups(hrNavCan(only('users.read'), true)).flat()).toHaveLength(1);
  });

  it('«جهات الاتصال» sits after the chats, needs contacts.read and hides while the section is off', () => {
    expect(visibleGroups(only('contacts.read')).flat().map((i) => i.to)).toEqual(['/admin/contacts']);
    expect(visibleGroups(contactsNavCan(() => true, false)).flat().map((i) => i.key)).not.toContain(
      'contacts',
    );
    expect(visibleGroups(() => true)[0]?.map((i) => i.key).slice(0, 3)).toEqual(['leads', 'inbox', 'contacts']);
  });
});
