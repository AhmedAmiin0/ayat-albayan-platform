import type { Permission } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { adminRedirect, firstAllowedPage, pagePermission } from './admin-access';
import { canDo, type Me } from '@ab/web-kit';

const me = (...permissions: Permission[]): Me => ({
  id: 'u1',
  email: null,
  role: 'admin',
  permissions,
});

describe('pagePermission', () => {
  it('maps the home, pages and their sub-pages', () => {
    expect(pagePermission('/admin')).toBe('dashboard.read');
    expect(pagePermission('/admin/')).toBe('dashboard.read');
    expect(pagePermission('/admin/payments')).toBe('payments.read');
    expect(pagePermission('/admin/students/abc/reports')).toBe('students.read');
    expect(pagePermission('/admin/roles')).toBe('roles.manage');
  });

  it('the price versions page needs pricing.manage; the calculator stays on pricing.read', () => {
    expect(pagePermission('/admin/price-lists')).toBe('pricing.manage');
    expect(pagePermission('/admin/pricing')).toBe('pricing.read');
    expect(adminRedirect(me('pricing.read'), '/admin/price-lists')).toBe('/admin/pricing');
    expect(adminRedirect(me('pricing.manage'), '/admin/price-lists')).toBeNull();
  });

  it('«التواصل» at /admin/communications needs what /admin/settings needs', () => {
    expect(pagePermission('/admin/communications')).toBe(
      pagePermission('/admin/settings/communications'),
    );
    expect(pagePermission('/admin/communications')).toBe('settings.read');
    expect(adminRedirect(me('payments.read'), '/admin/communications')).toBe('/admin/payments');
    expect(adminRedirect(me('settings.read'), '/admin/communications')).toBeNull();
  });

  it('the lesson library needs books.manage, apart from the booking page', () => {
    expect(pagePermission('/admin/lesson-books')).toBe('books.manage');
    expect(pagePermission('/admin/book')).toBe('booking.write');
    expect(adminRedirect(me('lessons.read'), '/admin/lesson-books')).toBe('/admin/schedule');
    expect(adminRedirect(me('books.manage'), '/admin/lesson-books')).toBeNull();
  });

  it('the contacts pages: the list and a contact need contacts.read, each catalogue its key', () => {
    expect(pagePermission('/admin/contacts')).toBe('contacts.read');
    expect(pagePermission('/admin/contacts/c1')).toBe('contacts.read');
    expect(pagePermission('/admin/contacts/tags')).toBe('tags.manage');
    expect(pagePermission('/admin/contacts/fields')).toBe('fields.manage');
    expect(pagePermission('/admin/contacts/import')).toBe('contacts.import');
    expect(adminRedirect(me('contacts.read'), '/admin/contacts/import')).toBe('/admin/contacts');
  });

  it('the staff list and a file open with either right; the page of the parts is a settings page', () => {
    for (const path of ['/admin/staff', '/admin/staff/s1']) {
      expect(pagePermission(path)).toEqual(['staff.read', 'staff.papers']);
      expect(adminRedirect(me('staff.read'), path)).toBeNull();
      expect(adminRedirect(me('staff.papers'), path)).toBeNull();
      expect(adminRedirect(me('users.read'), path)).toBe('/admin/users');
    }
    expect(pagePermission('/admin/settings/hr')).toBe('settings.read');
  });

  it('the departments open with staff.read and staff.write alone, never with the papers', () => {
    const path = '/admin/staff/departments';
    expect(adminRedirect(me('staff.read', 'staff.write'), path)).toBeNull();
    expect(adminRedirect(me('staff.papers'), path)).toBe('/admin/staff');
    expect(firstAllowedPage(me('staff.read', 'staff.write'))).toBe('/admin/staff');
  });

  it('the lessons in a leave need lessons.write, and are never where somebody lands', () => {
    expect(pagePermission('/admin/leave-lessons')).toBe('lessons.write');
    expect(pagePermission('/admin/leave-lessons/o1')).toBe('lessons.write');
    expect(adminRedirect(me('lessons.read'), '/admin/leave-lessons')).toBe('/admin/schedule');
    expect(firstAllowedPage(me('contacts.read', 'lessons.write'))).toBe('/admin/contacts');
  });

  it('does not confuse prefixes and leaves unknown paths open', () => {
    expect(pagePermission('/admin/paymentsx')).toBeNull();
    expect(pagePermission('/teacher')).toBeNull();
  });
});

describe('adminRedirect', () => {
  it('lets a permitted page through', () => {
    expect(adminRedirect(me('payments.read'), '/admin/payments')).toBeNull();
  });

  it('sends «محاسب» from the dashboard or students to its first page', () => {
    expect(adminRedirect(me('payments.read'), '/admin')).toBe('/admin/payments');
    expect(adminRedirect(me('payments.read'), '/admin/students')).toBe('/admin/payments');
  });

  it('lands on the contacts pages last, whatever their switch says', () => {
    expect(firstAllowedPage(me('contacts.read', 'payments.read'))).toBe('/admin/payments');
    expect(firstAllowedPage(me('tags.manage', 'users.read'))).toBe('/admin/users');
    expect(firstAllowedPage(me('contacts.read'))).toBe('/admin/contacts');
  });

  it('lands on the staff list last too, and still finds it for somebody with nothing else', () => {
    expect(firstAllowedPage(me('staff.read', 'users.read'))).toBe('/admin/users');
    expect(firstAllowedPage(me('staff.papers'))).toBe('/admin/staff');
  });

  it('sends a user with no admin page to /login', () => {
    expect(adminRedirect(me(), '/admin')).toBe('/login');
    expect(firstAllowedPage(null)).toBeNull();
  });

  it('keeps the system admin on the dashboard', () => {
    expect(firstAllowedPage(me('dashboard.read', 'payments.read'))).toBe('/admin');
  });
});

describe('canDo', () => {
  it('is false when signed out', () => {
    expect(canDo(null, 'payments.read')).toBe(false);
    expect(canDo(me('payments.read'), 'payments.read')).toBe(true);
  });
});
