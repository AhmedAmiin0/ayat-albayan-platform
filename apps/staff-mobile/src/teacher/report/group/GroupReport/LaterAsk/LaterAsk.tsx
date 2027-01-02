import { useLaterAsk } from '@/teacher/report/group/use-later-ask';
import type { LaterAskProps } from './LaterAsk.types';

/** The question on leaving, only in a lesson with several students. */
export function LaterAsk(props: LaterAskProps) {
  useLaterAsk(props);
  return null;
}
