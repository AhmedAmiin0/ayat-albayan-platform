import { usePublicConfig } from '@ab/mobile-kit';
import { hrPartOn } from '@ab/settings';

/** Off (or not answered yet) sends no request and shows no row. */
export const useStaffFileOn = (): boolean => hrPartOn(usePublicConfig(), 'staff_file');
