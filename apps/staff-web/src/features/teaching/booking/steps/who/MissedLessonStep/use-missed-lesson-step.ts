import { useQuery } from '@tanstack/react-query';
import { t, useClock, useViewerTz } from '@ab/web-kit';
import { makeupCandidatesQuery } from '@/features/teaching/booking/invoice/api.invoice';
import type { MakeupCandidate } from '@/features/teaching/booking/draft/contract';
import { usePickOnce } from '@/lib/state/use-pick-once';
import { lacks, pickPatch } from './missed-pick';
import type { MissedLessonStepProps } from './MissedLessonStep.types';

const emptyText = (preselectId: string | undefined) =>
  preselectId ? t.booking.makeup.noneForLesson : t.booking.makeup.none;

/** The preselected lesson is not among the candidates (and nothing is picked yet). */
const preselectMissing = (props: MissedLessonStepProps, data: MakeupCandidate[] | undefined) =>
  Boolean(props.preselectId && !props.draft.missed && data && lacks(data, props.preselectId));

export function useMissedLessonStep(props: MissedLessonStepProps) {
  const { draft, preselectId, onChange } = props;
  const clock = { ...useClock(), tz: useViewerTz() };
  const studentId = draft.students[0]?.id ?? '';
  const list = useQuery({ ...makeupCandidatesQuery(studentId), enabled: studentId !== '' });
  const pick = (c: MakeupCandidate) => onChange(pickPatch(c, draft.teacher));
  usePickOnce({
    wanted: Boolean(preselectId) && !draft.missed,
    items: list.data,
    match: (c) => c.lesson_id === preselectId,
    onPick: pick,
  });
  return {
    clock,
    list,
    pick,
    empty: list.data?.length === 0 ? emptyText(preselectId) : null,
    missing: preselectMissing(props, list.data),
  };
}
