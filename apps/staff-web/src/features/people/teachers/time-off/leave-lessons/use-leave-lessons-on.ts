import { hrPartOn } from '@ab/settings';
import { usePublicConfig } from '@ab/web-kit';

/** The part «leave and its lessons» (docs/81 §1): off until the settings answer. */
export const useLeaveLessonsOn = (): boolean => hrPartOn(usePublicConfig(), 'leave_lessons');
