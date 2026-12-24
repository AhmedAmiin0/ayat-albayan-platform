import type { DealBoard, PipelineOwner } from '@ab/shared';
import type { PipelineSourceProps } from '@/inbox/leads/pipeline/pipeline.types';

export type DealListProps = PipelineSourceProps;

/** What stands in place of the list: no contacts.read, no usable pipeline, a failed first read. */
export type DealBodyKind = 'denied' | 'missing' | 'failed' | 'loading' | 'list';

/** The reads a deal view's state is derived from. */
export interface DealReadState {
  board: DealBoard | undefined;
  boardError: unknown;
  boardAt: number;
  /** contacts.read: without it nothing is asked. */
  contacts: boolean;
  owner: PipelineOwner;
  list: { isError: boolean; isPending: boolean; hasData: boolean; at: number };
}

/** A stage as the move and new-deal sheets list it. */
export interface DealStageRef {
  id: string;
  name: string;
}
