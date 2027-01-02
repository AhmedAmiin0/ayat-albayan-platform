import type { HrSettingsView } from '@ab/shared';
import type { Permission } from '@ab/catalog';
import type { ComponentType } from 'react';
import { t } from '@ab/web-kit';
import { DepartmentsTab } from '@/features/people/staff/settings/DepartmentsTab';
import type { HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';
import { PaperKindsTab } from '@/features/people/staff/settings/PaperKindsTab';
import { PartsTab } from '@/features/people/staff/settings/PartsTab';
import type { TabPageProps } from '@/features/people/staff/settings/tab-page.types';

export const TAB_IDS = 'hr-settings';

export const TAB_PAGE: Readonly<Record<HrTab, ComponentType<TabPageProps>>> = {
  parts: PartsTab,
  papers: PaperKindsTab,
  departments: DepartmentsTab,
};

/** The button beside the tabs and the right it needs; the parts have none to add. */
export const TAB_ADD: Readonly<Partial<Record<HrTab, { label: string; right: Permission }>>> = {
  papers: { label: t.hr.paperKinds.add, right: 'settings.write' },
  departments: { label: t.hr.departments.add, right: 'staff.write' },
};

export const staffFileWorks = (settings: HrSettingsView): boolean =>
  settings.parts.some(({ part, live }) => part === 'staff_file' && live);
