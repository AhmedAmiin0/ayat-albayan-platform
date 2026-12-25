import type { StaffFile } from '@ab/shared';
import { t, type TabOption } from '@ab/web-kit';
import type { StaffFileTab } from '@/features/people/staff/records/StaffFilePage/staff-file-tabs.schemas';

const T = t.hr.file.tabs;
export const STAFF_FILE_TABS_ID = 'staff-file';

interface Shown {
  contract: boolean;
  papers: boolean;
  /** Not known before the papers arrive. */
  count: number | undefined;
}

const NAMES = [
  { fits: ({ contract, papers }: Shown) => contract && papers, name: T.both },
  { fits: ({ papers }: Shown) => papers, name: T.papers },
];

/** The second tab is named after what this caller may see of it. */
export const fileTabs = (shown: Shown): TabOption<StaffFileTab>[] => [
  { value: 'data', label: T.data },
  {
    value: 'papers',
    label: NAMES.find(({ fits }) => fits(shown))?.name ?? T.contract,
    ...(shown.count === undefined ? {} : { count: shown.count }),
  },
];

/**
 * Nothing in it as far as this caller sees, so it may be deleted; `papers` is undefined until they
 * are known. The server refuses for what does not show here.
 */
export const looksEmpty = ({ contracts = [] }: StaffFile, papers: number | undefined): boolean =>
  contracts.length === 0 && papers === 0;
