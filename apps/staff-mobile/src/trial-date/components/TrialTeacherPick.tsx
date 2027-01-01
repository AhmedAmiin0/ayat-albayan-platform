import type { Gender, Program } from '@ab/catalog';
import { teacherName, type BookingTeacherOption } from '@ab/schedule';
import { useState } from 'react';
import { View } from 'react-native';
import { KeepTeacher, TeacherStep } from '@/booking';
import { t, locale } from '@ab/mobile-kit';

interface TrialTeacherPickProps {
  studentId: string;
  /** The last trial's teacher; null when the student never had one. */
  current: { id: string; name: string } | null;
  /** The student's program, the filter's start (quran when unknown). */
  program: Program;
  /** The student's teacher-gender preference (history.teacher_gender_pref), the filter's start. */
  gender?: Gender | null | undefined;
  onKeep: () => void;
  onPick: (teacher: { id: string; name: string }) => void;
}

/** The last trial's teacher is suggested first; others use the booking's filters. */
export function TrialTeacherPick({
  studentId,
  current,
  program,
  gender = null,
  onKeep,
  onPick,
}: TrialTeacherPickProps) {
  const [filter, setFilter] = useState<{ program: Program; gender: Gender | null }>({
    program,
    gender,
  });
  const pick = (o: BookingTeacherOption) => onPick({ id: o.id, name: teacherName(o, locale) });
  return (
    <View style={{ gap: 12 }}>
      <KeepTeacher
        studentId={studentId}
        teacher={current}
        title={t.trialDate.lastTeacher}
        onKeep={onKeep}
      />
      <TeacherStep
        {...filter}
        students={[{ id: studentId }]}
        onFilter={(f) => setFilter((old) => ({ ...old, ...f }))}
        onPick={pick}
      />
    </View>
  );
}
