import { View } from 'react-native';
import { Button, Note, space, t } from '@ab/mobile-kit';
import { Refusal } from '@/teaching/stand-in/LeaveScreen/LessonDecision/Refusal';
import { StandInChoice } from '@/teaching/stand-in/StandInChoice';
import type { StandInChangeProps } from './StandInChange.types';
import { useStandInChange } from './use-stand-in-change';

/** Of a lesson a stand-in holds: whose it is, and the way to give it to somebody else or back. */
export function StandInChange(props: StandInChangeProps) {
  const s = useStandInChange(props);
  if (s.insteadOf === null) return null;
  return (
    <View style={{ gap: space[2] }}>
      <Note>{s.insteadOf}</Note>
      {s.changeable && !s.isOpen ? (
        <Button variant="secondary" label={t.hr.standIn.change.action} onPress={s.open} />
      ) : null}
      {s.isOpen ? (
        <>
          <StandInChoice
            row={s.row}
            candidates={s.candidates}
            teacherId={s.teacher?.id ?? null}
            onChoose={s.mark}
          />
          {s.told === null ? null : <Note>{s.told}</Note>}
          <Refusal failure={s.failure} />
          <Button
            label={t.hr.standIn.change.save}
            busy={s.saving}
            disabled={s.save === null}
            onPress={() => s.save?.()}
          />
          <Button variant="ghost" label={t.common.back} disabled={s.saving} onPress={s.close} />
        </>
      ) : null}
    </View>
  );
}
