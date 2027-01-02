import type { PaperDraft } from '@ab/client-core';
import type { StaffPapers } from '@ab/shared';
import type { AccountHome } from '@/account/account.types';
import type { Ref } from 'react';
import type { ScrollView } from 'react-native';
import type { ReadState } from '@/core/lib/query/read-state';
import type { RefreshPageProps } from '@/core/ui/layout/RefreshPage';

export interface MyPapersScreenProps {
  /** The account page it was opened from, for back on a tapped notice. */
  home: `${AccountHome}/account`;
}

export type PaperKind = StaffPapers['kinds'][number];

export interface PaperSending {
  send: (draft: PaperDraft) => void;
  isPending: boolean;
  /** Why the last one did not arrive; null until then and after `reset`. */
  error: Error | null;
  reset: () => void;
}

export interface MyPapersView {
  bodyRef: Ref<ScrollView>;
  /** null once `papers` may be shown. */
  state: ReadState | null;
  papers: StaffPapers['papers'];
  kinds: readonly PaperKind[];
  /** Asked for and not sent yet; one that waits is in the list already. */
  needed: readonly PaperKind[];
  /** The kind the open form starts with; null while the form is closed. */
  formKind: string | null;
  /** A form may be opened: none is, and the office takes at least one kind. */
  canSend: boolean;
  startSending: () => void;
  sending: PaperSending;
  sent: boolean;
  /** The office is told of papers too, and accepts them on the website only. */
  reviews: boolean;
  /** Does nothing while a paper is on its way. */
  openForm: (kindId: string) => void;
  closeForm: () => void;
  pull: Pick<RefreshPageProps, 'refreshing' | 'onRefresh'>;
  retry: () => void;
  back: () => void;
}
