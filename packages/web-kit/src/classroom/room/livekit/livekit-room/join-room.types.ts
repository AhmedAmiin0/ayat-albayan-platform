import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';

export interface JoinTarget {
  url: string;
  token: string;
  media: MediaChoice;
}
