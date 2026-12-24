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
  /** The page it is opened from; default the dashboard. */
  under?: Crumb;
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
  'leave-lessons': {
    label: t.hr.standIn.web.title,
    under: { label: t.nav.teachers, to: '/admin/teachers' },
  },
};

/** /admin/students/$id/reports[/$lessonId]: the report history, or one report. */
function reportCrumbs(lessonId: string | undefined): Crumb[] {
  return [{ label: t.nav.students, to: '/admin/students' }, { label: lessonId ? t.reports.formTitle : t.reports.history }];
}

/** Running-head breadcrumbs for an /admin path (docs/07 §7). Unknown paths get none. */
export function crumbsFor(pathname: string): Crumb[] {
  const [root, section, id, sub, lessonId] = pathname.split('/').filter(Boolean);
  if (root !== 'admin') return [];
  if (!section) return [{ label: t.nav.dashboard }];
  const s = SECTIONS[section];
  if (!s) return [];
  if (section === 'students' && sub === 'reports') return reportCrumbs(lessonId);
  if (id && s.profile && (section === 'students' || section === 'teachers')) {
    return [{ label: s.label, to: `/admin/${section}` }, { label: s.profile }];
  }
  return [s.under ?? { label: t.nav.dashboard, to: '/admin' }, { label: s.label }];
}
