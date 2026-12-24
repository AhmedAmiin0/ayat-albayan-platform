import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { ADMIN_NAV_ITEMS } from './admin-nav-items';
import { crumbsFor } from './crumb-trail';

describe('crumbsFor', () => {
  it.each([
    ['/admin', [{ label: t.nav.dashboard }]],
    ['/admin/students', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.nav.students }]],
    ['/admin/leads/', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.nav.leads }]],
    ['/admin/job-applicants', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.nav.jobApplicants }]],
    ['/admin/pricing', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.pricing.title }]],
    ['/admin/schedule', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.schedule.nav }]],
    ['/admin/book', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.booking.title }]],
    ['/admin/payouts', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.nav.payouts }]],
    ['/admin/students/abc', [{ label: t.nav.students, to: '/admin/students' }, { label: t.students.profile }]],
    ['/admin/teachers/abc', [{ label: t.nav.teachers, to: '/admin/teachers' }, { label: t.teachers.profile }]],
    ['/admin/staff', [{ label: t.nav.dashboard, to: '/admin' }, { label: t.hr.parts.module.name }]],
    ['/admin/staff/abc', [{ label: t.hr.parts.module.name, to: '/admin/staff' }, { label: t.hr.parts.staff_file.name }]],
    ['/admin/students/abc/reports', [{ label: t.nav.students, to: '/admin/students' }, { label: t.reports.history }]],
    ['/admin/students/abc/reports/l1', [{ label: t.nav.students, to: '/admin/students' }, { label: t.reports.formTitle }]],
  ])('%s', (path, crumbs) => {
    expect(crumbsFor(path)).toEqual(crumbs);
  });

  // docs/65 UX-9: classrooms, finance, invoices, feedback, short links and receivables had none.
  it.each(ADMIN_NAV_ITEMS.map((item) => [item.to, item.label]))(
    'every nav page has its trail under its nav name: %s',
    (path, label) => {
      expect(crumbsFor(path).at(-1)).toEqual({ label });
      expect(crumbsFor(path).length).toBeGreaterThan(1);
    },
  );

  it('a detail page under a nav page keeps the section crumb', () => {
    expect(crumbsFor('/admin/short-links/abc')).toEqual([
      { label: t.nav.dashboard, to: '/admin' },
      { label: t.nav.shortLinks },
    ]);
  });

  it('has none outside /admin or for unknown sections', () => {
    expect(crumbsFor('/teacher')).toEqual([]);
    expect(crumbsFor('/admin/nope')).toEqual([]);
  });
});
