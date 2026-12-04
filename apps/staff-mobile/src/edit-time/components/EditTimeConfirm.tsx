import type { LessonView, TimeEditMode } from '@ab/schedule';
import { View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import {
  chosenStart,
  isBookable,
  isChanged,
  willNotify,
  type EditState,
} from '@/edit-time/lib/edit-time-body';
import { EditTimeNotify } from './EditTimeNotify';
import { correctNotes } from '@/edit-time/lib/edit-time-notes';
import { changeLine, teacherLine } from '@/edit-time/lib/edit-time-text';
import { useClockCycle, useViewerTz, zoneNote } from '@/core/lib/clock';

export interface EditTimeConfirmProps {
  lesson: LessonView;
  mode: TimeEditMode;
  state: EditState;
  now: Date;
  /** The payout is locked, so a length-change notice would promise what the save cannot do. */
  payoutLocked: boolean;
  onNotify: (notify: boolean) => void;
}

/** The guardian toggle shows only for a later start. */
export function EditTimeConfirm({
  lesson,
  mode,
  state,
  now,
  payoutLocked,
  onNotify,
}: EditTimeConfirmProps) {
  const cycle = useClockCycle();
  const tz = useViewerTz();
  const { color } = useTheme();
  const text = {
    fontFamily: type.ui[500],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink2,
  };
  if (!isBookable(state.durationMin)) return null;
  if (!isChanged(lesson, state)) return <AppText style={text}>{t.editTime.unchanged}</AppText>;
  const notes = mode === 'correct' ? correctNotes(lesson, state, payoutLocked) : [];
  return (
    <View style={{ gap: 6 }}>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ ...text, fontFamily: type.ui[700], color: color.ink }}
      >
        {changeLine(lesson, state, { tz, cycle })}
      </AppText>
      <AppText style={text}>{zoneNote(tz)}</AppText>
      <AppText style={text}>
        {teacherLine(lesson, chosenStart(lesson, state.picked), cycle)}
      </AppText>
      {willNotify(lesson, state, now) ? (
        <EditTimeNotify notify={state.notify} onNotify={onNotify} />
      ) : null}
      <AppText style={text}>{t.editTime.sameLesson}</AppText>
      {notes.map((note) => (
        <AppText key={note} style={text}>
          {note}
        </AppText>
      ))}
    </View>
  );
}
