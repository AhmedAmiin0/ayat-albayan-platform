import { myPapersQuery } from '@ab/client-core';
import type { StaffPapers } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import type { ScrollView } from 'react-native';
import { call, usePermissions } from '@ab/mobile-kit';
import { useStaffFileOn } from '@/account/staff/use-staff-file-on';
import { readStateOf, type ReadState } from '@/core/lib/query/read-state';
import { backWithin } from '@/core/nav/back-within';
import type { MyPapersScreenProps, MyPapersView, PaperKind } from './MyPapersScreen.types';
import { usePaperSending } from './use-paper-sending';

const NOTHING: StaffPapers = { papers: [], kinds: [] };

const neededOf = ({ papers, kinds }: StaffPapers): PaperKind[] => {
  const waiting = papers.filter((p) => p.state === 'waiting').map((p) => p.kind.id);
  return kinds.filter((kind) => kind.missing && !waiting.includes(kind.id));
};

const shownOf = (state: ReadState | null, data: StaffPapers = NOTHING): StaffPapers =>
  state === null ? data : NOTHING;

export function useMyPapersScreen({ home }: MyPapersScreenProps): MyPapersView {
  const on = useStaffFileOn();
  const can = usePermissions();
  const query = useQuery({ ...myPapersQuery(call), enabled: on });
  const [formKind, setFormKind] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const bodyRef = useRef<ScrollView>(null);
  const state = readStateOf(on, query);
  const shown = shownOf(state, query.data);
  const firstKind = shown.kinds[0]?.id ?? null;
  const sending = usePaperSending(() => {
    setSent(true);
    setFormKind(null);
    // «Sent» is said at the top, above where the button was.
    bodyRef.current?.scrollTo({ y: 0, animated: false });
  });
  const openForm = (kindId: string | null) => {
    // Another kind would replace the form that says how this paper went.
    if (sending.isPending && formKind !== null) return;
    sending.reset();
    setSent(false);
    setFormKind(kindId);
  };
  return {
    bodyRef,
    state,
    papers: shown.papers,
    kinds: shown.kinds,
    needed: neededOf(shown),
    formKind,
    sending,
    sent,
    reviews: state !== 'off' && can('staff.papers'),
    openForm,
    canSend: formKind === null && firstKind !== null,
    startSending: () => openForm(firstKind),
    closeForm: () => openForm(null),
    refreshing: query.isRefetching,
    refresh: () => void query.refetch(),
    back: () => backWithin(home),
  };
}
