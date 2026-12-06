import { t } from '@ab/web-kit';
import { ADMIN_NAV_ITEMS } from './admin-nav-items';

type CrumbTarget = '/admin' | '/admin/students' | '/admin/teachers';
export interface Crumb {
  label: string;
  /** Linked crumbs; the last one (current page) has none. */
  to?: CrumbTarget;
}

interface Section {
  label: string;
  profile?: string;
}

/** Each nav page under its nav name, so the trail, the nav and the heading agree (docs/65 UX-9). */
const NAV_SECTIONS: Record<string, Section> = Object.fromEntries(
  ADMIN_NAV_ITEMS.map((item) => [item.to.replace('/admin/', ''), { label: item.label }]),
);

const SECTIONS: Record<string, Section> = {
  ...NAV_SECTIONS,
  students: { label: t.nav.students, profile: t.students.profile },
  teachers: { label: t.nav.teachers, profile: t.teachers.profile },
  book: { label: t.booking.title },
};

/** /admin/students/$id/reports[/$lessonId]: the report history, or one report. */
function reportCrumbs(lessonId: string | undefined): Crumb[] {
  return [
    { label: t.nav.students, to: '/admin/students' },
    { label: lessonId ? t.reports.formTitle : t.reports.history },
  ];
}

/** Running-head breadcrumbs for an /admin path (docs/07 §7). Unknown paths get none. */
export function crumbsFor(pathname: string): Crumb[] {
  const [root, section, ...rest] = pathname.split('/').filter(Boolean);
  if (root !== 'admin') return [];
  return section ? sectionCrumbs(section, rest) : [{ label: t.nav.dashboard }];
}

const onReports = (section: string, sub: string | undefined) =>
  section === 'students' && sub === 'reports';
const PROFILE_HOME: Partial<Record<string, CrumbTarget>> = {
  students: '/admin/students',
  teachers: '/admin/teachers',
};

function sectionCrumbs(section: string, rest: string[]): Crumb[] {
  const [id, sub, lessonId] = rest;
  const s = SECTIONS[section];
  if (!s) return [];
  if (onReports(section, sub)) return reportCrumbs(lessonId);
  const home = PROFILE_HOME[section];
  if (id && home && s.profile) return [{ label: s.label, to: home }, { label: s.profile }];
  return [{ label: t.nav.dashboard, to: '/admin' }, { label: s.label }];
}
