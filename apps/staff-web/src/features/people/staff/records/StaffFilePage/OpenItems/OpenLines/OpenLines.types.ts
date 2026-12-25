import type { MouseEvent } from 'react';
import type { openLines } from '@/features/people/staff/records/StaffFilePage/OpenItems/open-items.helpers';

export interface OpenLinesProps {
  lines: ReturnType<typeof openLines>;
  /** Says nothing when nothing is open. */
  quiet: boolean;
  onFollow: (event: MouseEvent) => void;
}
