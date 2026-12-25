import type { ReactNode } from 'react';
import type { IconName } from '@ab/web-kit/components/ui/display/icon';
import type { RoomContext } from '@ab/web-kit/classroom/flow/room-kit';

export interface ClosingFrameProps {
  icon: IconName;
  /** The lesson as the page knows it; none: no top line. */
  context?: RoomContext | null;
  children: ReactNode;
}
