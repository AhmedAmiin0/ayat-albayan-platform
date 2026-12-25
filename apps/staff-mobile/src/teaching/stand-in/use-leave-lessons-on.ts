import { usePermissions, usePublicConfig } from '@ab/mobile-kit';
import { leaveLessonsOn } from './leave-lessons-on';

export const useLeaveLessonsOn = (): boolean => leaveLessonsOn(usePublicConfig(), usePermissions());
