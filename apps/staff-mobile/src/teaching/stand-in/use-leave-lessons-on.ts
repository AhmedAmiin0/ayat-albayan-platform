import { usePermissions, usePublicConfig } from '@ab/mobile-kit';
import { leaveLessonsOn } from '@/core/auth/leave-lessons-on';

export const useLeaveLessonsOn = (): boolean => leaveLessonsOn(usePublicConfig(), usePermissions());
