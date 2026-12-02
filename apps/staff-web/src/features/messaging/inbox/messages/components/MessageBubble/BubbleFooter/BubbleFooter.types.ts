import type { MessageView } from '@ab/shared';
import type { Clock } from '@ab/web-kit';

export interface FooterProps {
  m: MessageView;
  correctedBy: string | undefined;
  clock: Clock;
}
