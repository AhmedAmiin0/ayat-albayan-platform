import type { PickSource } from '@/core/lib/receipts/pick-file';
import type { PaperKind, PaperSending } from '@/account/staff/MyPapersScreen/MyPapersScreen.types';
import type { FilterPill } from '@ab/mobile-kit';

export interface SendPaperProps {
  kinds: readonly PaperKind[];
  /** The kind the form opens with. */
  firstKind: string;
  sending: PaperSending;
  onCancel: () => void;
}

export interface SendPaperView {
  kinds: FilterPill<string>[];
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
