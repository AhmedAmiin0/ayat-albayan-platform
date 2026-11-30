import type { PortalRecording, PortalStudent } from '@ab/shared';

export interface Props {
  student: Pick<PortalStudent, 'id' | 'code'>;
  /** Newest first, as the API sends them. */
  recordings: readonly PortalRecording[];
}
