import type { GoogleStatusView } from '@ab/catalog';

export interface ConnectionActionsProps {
  status: GoogleStatusView;
  onNote: (message: string) => void;
}
