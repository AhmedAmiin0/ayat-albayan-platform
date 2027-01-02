import { reportStage, type ReportStage, type StaffTree as DetailsRole } from '@ab/client-core';
import { missingReport, reportTarget, type FormTarget } from '@/core/lib/reports';
import { pushInTab } from '@/core/nav/back-within';
import { Fragment } from 'react';
import { View } from 'react-native';
import { t, useTheme, Button, useNow } from '@ab/mobile-kit';
import { DetailsGroup } from './DetailsGroup';
import { DetailsStudentRow } from './DetailsStudentRow';
import { reportHref, type DetailsLesson } from './details-text';

/** The teacher's one report form holds every student: its stage across them (docs/48). */
const TEACHER_LABEL: Record<ReportStage, string> = {
  write: t.reports.open,
  resume: t.reports.resume,
  window: t.reports.view,
  done: t.reports.view,
};

/** Her report stage once the lesson started (none before, or on a closed lesson, or no student). */
const teacherStage = (lesson: DetailsLesson, now: Date): ReportStage | null =>
  lesson.students.length > 0 ? reportStage(lesson, now) : null;

type OnReport = ((target: FormTarget) => void) | undefined;

interface DetailsStudentsProps {
  lesson: DetailsLesson;
  role: DetailsRole;
  /** Closes the sheet before a tap navigates (the next screen would open under the modal). */
  onLeave: () => void;
  /** The student whose file opened the sheet: no link back to it. */
  hereStudentId?: string | undefined;
  /** Where the teacher's report button goes (LessonDetailsSheet.onReport); else the reports tab. */
  onReport?: OnReport;
}

/** The press: the caller's own target, else today's reportHref in the current tab. */
const goReport = (p: { lesson: DetailsLesson; href: string; onReport: OnReport }) =>
  p.onReport ? p.onReport(reportTarget(p.lesson)) : pushInTab(p.href);

export function DetailsStudents(props: DetailsStudentsProps) {
  const { lesson, role, onLeave, hereStudentId, onReport } = props;
  const { color } = useTheme();
  const now = useNow();
  const mine = role === 'teacher' ? teacherStage(lesson, now) : null;
  const first = lesson.students[0];
  const href = mine && first ? reportHref(role, lesson, first) : null;
  return (
    <DetailsGroup label={t.schedule.students}>
      {lesson.students.map((student, i) => (
        <Fragment key={student.id}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: color.rule }} /> : null}
          <DetailsStudentRow
            lesson={lesson}
            student={student}
            role={role}
            onLeave={onLeave}
            here={student.id === hereStudentId}
          />
        </Fragment>
      ))}
      {mine && href ? (
        <View style={{ paddingTop: 4 }}>
          <Button
            variant="secondary"
            label={missingReport.write(lesson) ?? TEACHER_LABEL[mine]}
            onPress={() => {
              onLeave();
              goReport({ lesson, href, onReport });
            }}
          />
        </View>
      ) : null}
    </DetailsGroup>
  );
}
