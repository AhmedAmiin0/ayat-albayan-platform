import type { GoogleStatusView } from '@ab/catalog';

export interface SyncSwitchesProps {
  status: GoogleStatusView;
  onNote: (message: string) => void;
}

export type ConfirmLook = 'live' | 'plain';
