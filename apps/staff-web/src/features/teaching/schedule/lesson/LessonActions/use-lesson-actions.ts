import { STATUS_ROUTE_EVENTS, type LessonView, type StatusRouteEvent } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useJoinWindow, usePublicConfig, useNow, t } from '@ab/web-kit';
import { confirmLesson, LESSONS_KEY, setLessonStatus } from '@/features/teaching/schedule/api';
import { isConfirmable, isJoinable } from './lesson-flags';
import type { LessonActionsProps, LessonActionsState } from './LessonActions.types';

/** The API refuses outcomes before the start (409 not_started); only excuse is early. */
function eventsNow(lesson: LessonView, at: { now: number; teacher: boolean }): StatusRouteEvent[] {
  const started = Date.parse(lesson.starts_at) <= at.now;
  const early = (e: StatusRouteEvent) => e === 'excuse' && !at.teacher;
  return STATUS_ROUTE_EVENTS.filter(
    (e) => lesson.allowed_events.includes(e) && (started || early(e)),
  );
}

function useLessonMutations(onDone: (message: string) => void) {
  const queryClient = useQueryClient();
  const done = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: LESSONS_KEY });
    onDone(message);
  };
  const confirm = useMutation({
    mutationFn: confirmLesson,
    onSuccess: () => done(t.lessons.confirmed),
  });
  const status = useMutation({
    mutationFn: setLessonStatus,
    onSuccess: () => done(t.lessons.statusSaved),
  });
  return { confirm, status };
}

export function useLessonActions(props: LessonActionsProps): LessonActionsState {
  const { lesson } = props;
  const teacher = props.teacher === true;
  const { confirm, status } = useLessonMutations(props.onDone);
  // The live clock (docs/48): the outcomes appear by themselves at the start minute.
  const live = useNow();
  const win = useJoinWindow();
  const required = usePublicConfig().lesson_confirmation_required;
  return {
    busy: confirm.isPending || status.isPending,
    error: confirm.error ?? status.error,
    confirmable: isConfirmable(lesson, { required, teacher }),
    // One filled button: join (live clock) or a pending proposal's accept leads.
    stepDown: isJoinable(lesson, live, win) || props.proposalLeads === true,
    outcomes: eventsNow(lesson, { now: live.getTime(), teacher }),
    onConfirm: () => confirm.mutate(lesson.id),
    onOutcome: (event) => status.mutate({ id: lesson.id, event }),
    onChangeCourse: lesson.course_subscription_id ? props.onChangeCourse : undefined,
  };
}
