import type { SalesScheduleLesson } from '@ab/shared';
import { RIYADH_TZ } from '@ab/time';
import { useState } from 'react';
import { View } from 'react-native';
import { t, Button, ErrorLine, MoveReason } from '@ab/mobile-kit';
import {
  lessonDuration,
  reasonField,
  RescheduleDone,
  useRescheduleFailure,
  RescheduleHeading,
} from '@/teaching';
import { useSalesReschedule } from './lesson-actions-api';
import { SalesRescheduleSlot } from './SalesRescheduleSlot';

/** One lesson only (docs/16 row 37), same teacher's free slot; a clash answers 409. */
interface SalesRescheduleFormProps {
  lesson: SalesScheduleLesson;
  /** Done closes this sheet and the lesson details under it. */
  onDone: () => void;
}

export function SalesRescheduleForm({ lesson, onDone }: SalesRescheduleFormProps) {
  // docs/34 b: the family's zone; a missing one reads as the academy's (data default).
  const tz = lesson.students[0]?.tz ?? RIYADH_TZ;
  const durationMin = lessonDuration(lesson);
  const move = useSalesReschedule(lesson.id);
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const failure = useRescheduleFailure(move);
  const pick = (slot: string | null) => {
    move.reset();
    setStartsAt(slot);
  };
  if (move.data) return <RescheduleDone moved={move.data} scope="one" tz={tz} onClose={onDone} />;
  return (
    <View style={{ gap: 16 }}>
      <RescheduleHeading
        names={lesson.students.map((s) => s.name).join(t.common.listSeparator)}
        startsAt={lesson.starts_at}
        tz={tz}
      />
      <SalesRescheduleSlot
        {...{ lesson, durationMin, tz, failure }}
        value={startsAt}
        onPick={pick}
      />
      <MoveReason value={reason} onChange={setReason} />
      {failure?.kind === 'error' ? <ErrorLine message={failure.text} /> : null}
      <Button
        label={move.isPending ? t.common.saving : t.lessons.rescheduleSubmit}
        onPress={() => (startsAt ? move.mutate({ startsAt, ...reasonField(reason) }) : undefined)}
        busy={move.isPending}
        disabled={startsAt === null || durationMin === null}
      />
    </View>
  );
}
