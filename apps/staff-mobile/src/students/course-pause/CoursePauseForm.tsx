import { coursePauseErrorCode } from '@ab/client-core';
import type { CoursePauseStart } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { useState } from 'react';
import { View } from 'react-native';
import { StartDayPicker } from '@/assistants';
import { t, Field, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/more';
import { usePausePreview, useStartPause } from './course-pause-api';
import { pauseErrorText } from './course-pause-text';
import { SheetActions } from './SheetActions';
import { PausePreviewLine } from './PausePreviewLine';
import { UntilField } from './UntilField';

interface CoursePauseFormProps {
  studentId: string;
  onDone: () => void;
  onClose: () => void;
}

const bodyOf = (draft: {
  from: string;
  until: string | null;
  reason: string;
}): CoursePauseStart => {
  const reason = draft.reason.trim();
  return { fromDate: draft.from, untilDate: draft.until, ...(reason ? { reason } : {}) };
};

/** From Riyadh today by default, never a past day; no end means until resume; no family message. */
export function CoursePauseForm({ studentId, onDone, onClose }: CoursePauseFormProps) {
  // academy day (docs/34 b): a pause cuts at the academy's today.
  const [today] = useState(() => riyadhToday());
  const [from, setFrom] = useState(today);
  const [until, setUntil] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const start = useStartPause(studentId);
  const c = t.coursePause;
  const pickFrom = (day: string) => {
    setFrom(day);
    if (until !== null && until < day) setUntil(day);
  };
  // The preview's refusal blocks the confirm: another student shares the course (R-SCH-14).
  const preview = usePausePreview({ studentId, from, until });
  const isShared = coursePauseErrorCode(preview.error) === 'course_unattributed';
  const submit = () => start.mutate(bodyOf({ from, until, reason }), { onSuccess: onDone });
  return (
    <View style={{ gap: 16 }}>
      <StartDayPicker label={c.from} day={from} min={today} onChange={pickFrom} />
      <UntilField from={from} until={until} onChange={setUntil} />
      <Field label={c.reason} placeholder={c.reasonHint} value={reason} onChangeText={setReason} />
      <PausePreviewLine studentId={studentId} from={from} until={until} />
      <Note>{c.noMessage}</Note>
      {start.isError ? <ErrorLine message={pauseErrorText(start.error)} /> : null}
      <SheetActions
        label={c.confirm}
        busy={start.isPending}
        disabled={isShared}
        onConfirm={submit}
        onCancel={onClose}
      />
    </View>
  );
}
