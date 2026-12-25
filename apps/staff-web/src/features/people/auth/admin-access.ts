import type { Permission } from '@ab/catalog';
import { canDo, type Me } from '@ab/web-kit';

/** The key a page needs; of a list, any one opens it and the answer is cut by the others. */
type PageRight = Permission | readonly Permission[];

// The base role still gates /admin; inside, a custom role reaches only its permitted pages.
// The order is the landing order (firstAllowedPage); the menu has its own.
export const ADMIN_PAGES: readonly (readonly [prefix: string, right: PageRight])[] = [
  ['/admin/leads', 'leads.read'],
  ['/admin/inbox', 'inbox.read'],
  ['/admin/short-links', 'short_links.manage'],
  ['/admin/job-applicants', 'applicants.read'],
  ['/admin/students', 'students.read'],
  ['/admin/teachers', 'teachers.read'],
  ['/admin/schedule', 'lessons.read'],
  ['/admin/book', 'booking.write'],
  ['/admin/classrooms', 'lessons.read'],
  ['/admin/lesson-books', 'books.manage'],
  ['/admin/feedback', 'feedback.read'],
  ['/admin/payments', 'payments.read'],
  ['/admin/subscriptions', 'subscriptions.read'],
  ['/admin/payouts', 'payouts.read'],
  ['/admin/assistants', 'assistantpay.read'],
  ['/admin/expenses', 'expenses.read'],
  ['/admin/invoices', 'invoices.read'],
  ['/admin/receivables', 'receivables.read'],
  ['/admin/finance', 'dashboard.read'],
  ['/admin/pricing', 'pricing.read'],
  ['/admin/price-lists', 'pricing.manage'],
  ['/admin/settings', 'settings.read'],
  // It opens /admin/settings/communications, so it needs the same permission (docs/23 §2d).
  ['/admin/communications', 'settings.read'],
  ['/admin/translations', 'translations.manage'],
  ['/admin/activity', 'activity.read'],
  ['/admin/roles', 'roles.manage'],
  ['/admin/users', 'users.read'],
  // Last: these answer «not found» while their switch is off, so they never are the landing.
  ['/admin/contacts', 'contacts.read'],
  ['/admin/contacts/tags', 'tags.manage'],
  ['/admin/contacts/fields', 'fields.manage'],
  ['/admin/contacts/import', 'contacts.import'],
  ['/admin/staff', ['staff.read', 'staff.papers']],
  ['/admin/staff/departments', 'staff.read'],
  ['/admin/leave-lessons', 'lessons.write'],
];

/** The /admin home is the dashboard. */
const HOME: Permission = 'dashboard.read';

function matches(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** Whether one of the page's rights is held. */
const hasRight = (can: (key: Permission) => boolean, right: PageRight): boolean =>
  [right].flat().some((key) => can(key));

/** The right a path under /admin needs; the home needs dashboard.read. */
export function pagePermission(pathname: string): PageRight | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin') return HOME;
  const hits = ADMIN_PAGES.filter(([prefix]) => matches(path, prefix));
  const best = hits.sort((a, b) => b[0].length - a[0].length)[0];
  return best ? best[1] : null;
}

/** The first page this user may open: the dashboard, else the first page in ADMIN_PAGES. */
export function firstAllowedPage(me: Me | null): string | null {
  if (canDo(me, HOME)) return '/admin';
  return ADMIN_PAGES.find(([, right]) => hasRight((key) => canDo(me, key), right))?.[0] ?? null;
}

/**
 * For the /admin layout's beforeLoad: null when `pathname` may be shown, else where to go
 * instead (the first allowed page, or /login when there is none).
 */
export function adminRedirect(me: Me | null, pathname: string): string | null {
  const needed = pagePermission(pathname);
  if (!needed || hasRight((key) => canDo(me, key), needed)) return null;
  return firstAllowedPage(me) ?? '/login';
}
