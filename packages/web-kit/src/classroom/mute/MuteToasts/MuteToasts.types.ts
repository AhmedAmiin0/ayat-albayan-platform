import type { ReactNode } from 'react';
import type { MuteController } from '@ab/web-kit/classroom/mute/use-mute';

export interface MuteToastsProps {
  mute: Pick<MuteController, 'toast' | 'dismiss'>;
  children?: ReactNode;
}
