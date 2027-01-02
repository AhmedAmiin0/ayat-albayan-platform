import { t } from '@ab/web-kit';
import { ADMIN_NAV_ITEMS } from './admin-nav-items';

type CrumbTarget = '/admin' | '/admin/leave-lessons' | ProfileSection['to'];
export interface Crumb {
  label: string;
  /** Linked crumbs; the last one (current page) has none. */
  to?: CrumbTarget;
}

interface Section {
  label: string;
  /** The page it is opened from; default the dashboard. */
  under?: Crumb;
  /** The page of one of its rows, reached from the section's own page. */
  row?: { label: string; to: CrumbTarget };
}

/** A section whose rows open a page of their own. */
interface ProfileSection extends Section {
  to: '/admin/students' | '/admin/teachers' | '/admin/staff';
  profile: string;
}

/** Each nav page under its nav name, so the trail, the nav and the heading agree (docs/65 UX-9). */
const NAV_SECTIONS: Record<string, Section> = Object.fromEntries(
  ADMIN_NAV_ITEMS.map((item) => [item.to.replace('/admin/', ''), { label: item.label }]),
);

const SECTIONS: Record<string, Section> = {
  ...NAV_SECTIONS,
  book: { label: t.booking.title },
  'leave-lessons': {
    label: t.hr.standIn.web.title,
    under: { label: t.nav.teachers, to: '/admin/teachers' },
    row: { label: t.hr.standIn.web.oneLeave, to: '/admin/leave-lessons' },
  },
};

const PROFILES: Record<string, ProfileSection> = {
  students: { label: t.nav.students, to: '/admin/students', profile: t.students.profile },
  teachers: { label: t.nav.teachers, to: '/admin/teachers', profile: t.teachers.profile },
  staff: {
    label: t.hr.parts.module.name,
    to: '/admin/staff',
    profile: t.hr.parts.staff_file.name,
  },
};

/** A page of its own where the section's other addresses are somebody's profile. */
const OWN_PAGES: Readonly<Record<string, string>> = {
  'staff/departments': t.hr.departments.caption,
};
const pageLabel = (page: ProfileSection, path: string): string => OWN_PAGES[path] ?? page.profile;

/** /admin/students/$id/reports[/$lessonId]: the report history, or one report. */
function reportCrumbs(lessonId: string | undefined): Crumb[] {
  return [
    { label: t.nav.students, to: '/admin/students' },
    { label: lessonId ? t.reports.formTitle : t.reports.history },
  ];
}

function sectionCrumbs({ label, under, row }: Section, id: string | undefined): Crumb[] {
  const first = under ?? { label: t.nav.dashboard, to: '/admin' };
  if (!id || !row) return [first, { label }];
  return [first, { label, to: row.to }, { label: row.label }];
}

/** Running-head breadcrumbs for an /admin path (docs/07 §7). Unknown paths get none. */
export function crumbsFor(pathname: string): Crumb[] {
  const [root, section, id, sub, lessonId] = pathname.split('/').filter(Boolean);
  if (root !== 'admin') return [];
  if (!section) return [{ label: t.nav.dashboard }];
  const s = SECTIONS[section];
  if (!s) return [];
  if (section === 'students' && sub === 'reports') return reportCrumbs(lessonId);
  const page = PROFILES[section];
  if (id && page)
    return [{ label: page.label, to: page.to }, { label: pageLabel(page, `${section}/${id}`) }];
  return sectionCrumbs(s, id);
}
