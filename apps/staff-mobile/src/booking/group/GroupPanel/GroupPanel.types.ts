import type { BookFailure } from '@/booking/shared/booking-errors';
import type { StudentChoice, TrialDraft } from '@/booking/trial/lib/draft';

/** A change computed from the latest draft: an upload ends after renders that changed it. */
export type DraftUpdate = (change: (latest: TrialDraft) => Partial<TrialDraft>) => void;

export interface GroupPanelProps {
  draft: TrialDraft;
  update: DraftUpdate;
  /** The wizard's request id: each family's invoice uploads under it, like the first's. */
  requestId: string;
  /** The answer to duplicate_student so far: the child on file can share the lesson. */
  choice: StudentChoice;
  /** The current refusal: its duplicate notice is where the child on file is chosen. */
  failure: BookFailure | null;
  /** Drops the refusal once the family whose file was refused picks another. */
  clearFailure: () => void;
}
