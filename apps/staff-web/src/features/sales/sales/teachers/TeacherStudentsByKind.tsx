import {
  countByKind,
  splitByStatus,
  STUDENT_LIST_KINDS,
  type SalesTeacherView,
  type StudentListKind,
} from '@ab/shared';
import { useState } from 'react';
import { SegmentedControl, t } from '@ab/web-kit';
import { TeacherStudentItem } from './TeacherStudentItem';

const L = t.studentLists;
const S = t.enums.studentStatus;
const LABEL: Record<StudentListKind, string> = {
  active: L.active,
  trial: L.trial,
  renewal: S.pending_renewal,
  stopped: S.churned,
  all: L.all,
};
const EMPTY: Record<StudentListKind, string> = {
  active: L.emptyActive,
  trial: L.emptyTrial,
  renewal: L.emptyAll,
  stopped: L.emptyAll,
  all: L.emptyAll,
};

/** Every status in one segment, so they add up to «all» (paused included; docs/65 DATA-7). */
export function TeacherStudentsByKind({ teacher }: { teacher: SalesTeacherView }) {
  const [kind, setKind] = useState<StudentListKind>('active');
  const { students } = teacher;
  const shown = splitByStatus(students, kind);
  const counts = countByKind(students);
  const options = STUDENT_LIST_KINDS.map((value) => ({
    value,
    label: LABEL[value],
    count: counts[value],
  }));
  return (
    <section aria-label={t.sales.teachers.students} className="grid gap-2">
      <h3 className="flex items-baseline justify-between gap-2 font-semibold">
        {t.sales.teachers.students}
        <span className="text-xs font-normal text-ink-3">{t.schedule.viewerTime}</span>
      </h3>
      <SegmentedControl label={L.kinds} options={options} value={kind} onChange={setKind} className="justify-self-start" />
      {shown.length === 0 ? (
        <p className="text-sm text-ink-3">{EMPTY[kind]}</p>
      ) : (
        <ul className="border-t border-rule">
          {shown.map((s) => (
            <TeacherStudentItem key={s.id} student={s} />
          ))}
        </ul>
      )}
    </section>
  );
}
