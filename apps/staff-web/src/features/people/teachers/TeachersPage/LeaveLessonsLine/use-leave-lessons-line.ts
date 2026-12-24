import { useLeavesToDecide } from '@/features/people/teachers/time-off/leave-lessons';

export const useLeaveLessonsLine = () => ({ left: useLeavesToDecide()?.left ?? 0 });
