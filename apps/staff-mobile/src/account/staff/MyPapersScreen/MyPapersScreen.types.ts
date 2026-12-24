import type { StaffPapers } from '@ab/shared';
import type { AccountHome } from '@/account/account.types';
import type { ReadState } from '@/core/lib/query/read-state.types';

export interface MyPapersScreenProps {
  /** The account page it was opened from, for back on a tapped notice. */
  home: `${AccountHome}/account`;
}

export type PaperKind = StaffPapers['kinds'][number];

export interface MyPapersView {
  /** null once `papers` may be shown. */
  state: ReadState | null;
  papers: StaffPapers['papers'];
  kinds: readonly PaperKind[];
  /** Asked for and not sent yet; one that waits is in the list already. */
  needed: readonly PaperKind[];
  /** The kind the open form starts with; null while the form is closed. */
  formKind: string | null;
  sent: boolean;
  /** The office is told of papers too, and accepts them on the website only. */
  reviews: boolean;
  openForm: (kindId: string) => void;
  onSent: () => void;
  refreshing: boolean;
  refresh: () => void;
  back: () => void;
}
