import type { StaffCandidate } from '@ab/shared';

export interface SameNameFileProps {
  person: Pick<StaffCandidate, 'same_name_file'>;
}
