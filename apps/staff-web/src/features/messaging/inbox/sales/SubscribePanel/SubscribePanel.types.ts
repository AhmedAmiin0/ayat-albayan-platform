import type { ThreadPeople } from '@ab/shared';

export interface SubscribePanelProps {
  people: ThreadPeople;
}

export type PanelStudent = ThreadPeople['students'][number];
