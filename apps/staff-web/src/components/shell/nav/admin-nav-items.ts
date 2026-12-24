import type { Permission } from '@ab/catalog';
import type { IconName } from '@ab/web-kit';
import { t } from '@ab/web-kit';

// The one list of admin pages (docs/07 §7), shared by sidebar and sheet; only existing routes.
export const ADMIN_NAV_GROUPS = [
  [
    { key: 'leads', to: '/admin/leads', label: t.nav.leads, icon: 'phone', permission: 'leads.read' },
    { key: 'inbox', to: '/admin/inbox', label: t.nav.inbox, icon: 'chat', permission: 'inbox.read' },
    {
      key: 'contacts', to: '/admin/contacts', label: t.crm.contacts.web.nav, icon: 'person',
      permission: 'contacts.read',
    },
    {
      key: 'shortLinks', to: '/admin/short-links', label: t.nav.shortLinks, icon: 'link',
      permission: 'short_links.manage',
    },
    { key: 'jobApplicants', to: '/admin/job-applicants', label: t.nav.jobApplicants, icon: 'brief', permission: 'applicants.read' },
  ],
  [
    { key: 'students', to: '/admin/students', label: t.nav.students, icon: 'users', permission: 'students.read' },
    { key: 'teachers', to: '/admin/teachers', label: t.nav.teachers, icon: 'teacher', permission: 'teachers.read' },
    { key: 'schedule', to: '/admin/schedule', label: t.schedule.nav, icon: 'calendar', permission: 'lessons.read' },
    { key: 'classrooms', to: '/admin/classrooms', label: t.classroom.admin.nav, icon: 'monitor', permission: 'lessons.read' },
    {
      key: 'lessonBooks', to: '/admin/lesson-books', label: t.bookLibrary.nav, icon: 'template',
      permission: 'books.manage',
    },
    { key: 'feedback', to: '/admin/feedback', label: t.nav.feedback, icon: 'star', permission: 'feedback.read' },
  ],
  // Every money page in one titled section (see MONEY_GROUP).
  [
    { key: 'payments', to: '/admin/payments', label: t.payments.title, icon: 'card', permission: 'payments.read' },
    { key: 'subscriptions', to: '/admin/subscriptions', label: t.nav.subscriptions, icon: 'box', permission: 'subscriptions.read' },
    { key: 'payouts', to: '/admin/payouts', label: t.nav.payouts, icon: 'wallet', permission: 'payouts.read' },
    { key: 'assistants', to: '/admin/assistants', label: t.assistants.nav, icon: 'person', permission: 'assistantpay.read' },
    { key: 'expenses', to: '/admin/expenses', label: t.nav.expenses, icon: 'receipt', permission: 'expenses.read' },
    { key: 'invoices', to: '/admin/invoices', label: t.finance.invoicesTitle, icon: 'download', permission: 'invoices.read' },
    { key: 'receivables', to: '/admin/receivables', label: t.finance.receivablesTitle, icon: 'clock', permission: 'receivables.read' },
    { key: 'finance', to: '/admin/finance', label: t.finance.summaryTitle, icon: 'grid', permission: 'dashboard.read' },
  ],
  [
    {
      key: 'pricing',
      to: '/admin/pricing',
      label: t.pricing.title,
      icon: 'globe',
      permission: 'pricing.read',
    },
    {
      key: 'priceLists',
      to: '/admin/price-lists',
      label: t.priceVersions.nav,
      icon: 'copy',
      permission: 'pricing.manage',
    },
    {
      key: 'settings',
      to: '/admin/settings',
      label: t.settings.title,
      icon: 'sliders',
      permission: 'settings.read',
    },
    {
      key: 'translations',
      to: '/admin/translations',
      label: t.translations.nav,
      icon: 'template',
      permission: 'translations.manage',
    },
    {
      key: 'activity',
      to: '/admin/activity',
      label: t.nav.activity,
      icon: 'clock',
      permission: 'activity.read',
    },
    {
      key: 'roles',
      to: '/admin/roles',
      label: t.nav.roles,
      icon: 'users',
      permission: 'roles.manage',
    },
    {
      key: 'users',
      to: '/admin/users',
      label: t.users.nav,
      icon: 'users',
      permission: 'users.read',
    },
    {
      key: 'staff',
      to: '/admin/staff',
      label: t.hr.parts.module.name,
      icon: 'badge',
      permission: ['staff.read', 'staff.papers'],
    },
  ],
] as const satisfies readonly (readonly {
  key: string;
  to: string;
  label: string;
  icon: IconName;
  permission: Permission | readonly Permission[];
}[])[];

export const MONEY_GROUP = 'payments';

/** Every admin nav item in one flat list (the top bar's page title). */
export const ADMIN_NAV_ITEMS = ADMIN_NAV_GROUPS.flat();

export type NavKey = (typeof ADMIN_NAV_ITEMS)[number]['key'];

/** The groups with only the items `can` allows; empty groups dropped (sidebar and sheet alike). */
export function visibleGroups(can: (permission: Permission) => boolean) {
  return ADMIN_NAV_GROUPS.map((group) =>
    group.filter((item) => [item.permission].flat().some(can)),
  ).filter((group) => group.length > 0);
}
