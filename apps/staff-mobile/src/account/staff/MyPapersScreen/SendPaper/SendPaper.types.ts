import type { PickSource } from '@/core/lib/receipts/pick-file';
import type { PaperKind } from '@/account/staff/MyPapersScreen/MyPapersScreen.types';

export interface SendPaperProps {
  kinds: readonly PaperKind[];
  /** The kind the form opens with. */
  firstKind: string;
  onSent: () => void;
  onCancel: () => void;
}

export interface SendPaperView {
  kinds: { value: string; label: string }[];
  kindId: string;
  setKind: (kindId: string) => void;
  /** «File: scan.pdf», once one is chosen. */
  picked: string | null;
  picking: boolean;
  pick: (source: PickSource) => void;
  until: string;
  /** The server's today where the person is: a paper that ended already is not sent. */
  today: string;
  setUntil: (day: string) => void;
  problem: string | null;
  ready: boolean;
  sending: boolean;
  send: () => void;
}
