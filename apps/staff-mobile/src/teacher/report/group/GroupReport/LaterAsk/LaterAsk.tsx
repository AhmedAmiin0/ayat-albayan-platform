import { useLaterAsk } from '@/teacher/report/group/use-later-ask';
import type { LaterAskProps } from './LaterAsk.types';

/** The question on leaving: who is still missing, or words that would be lost. */
export function LaterAsk(props: LaterAskProps) {
  useLaterAsk(props);
  return null;
}
