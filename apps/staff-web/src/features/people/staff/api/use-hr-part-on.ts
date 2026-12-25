import { hrPartOn, type HrPart } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** Whether a part works now (its switches are public settings): off until the settings answer. */
export const useHrPartOn = (part: HrPart): boolean => hrPartOn(usePublicConfig(), part);
