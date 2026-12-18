import { Section, t } from '@ab/mobile-kit';
import { LessonResources } from '@/lessons';
import { ReportBody } from '@/report';
import { LoadState } from '@/ui';
import { LessonFiles } from '@/recordings/LessonFiles';
import { LessonRecording } from '@/recordings/LessonRecording';
import type { LessonBodyProps } from './LessonBody.types';
import { LessonPages } from './LessonPages';
import { partTitle } from './lesson-body.helpers';
import { useLessonBody } from './use-lesson-body';

/**
 * The lesson page's body: the recording(s), the report, the book pages the teacher marked (docs/78
 * Part 1), its files, then what the teacher attached to it, which stays after the lesson ends
 * (docs/72 Part 7 item 7).
 */
export function LessonBody({ view, studentId }: LessonBodyProps) {
  const { reportId, report, parts } = useLessonBody({ view });
  return (
    <>
      {parts.map((rec, i) => (
        <LessonRecording
          key={rec.id}
          studentId={studentId}
          recordingId={rec.id}
          title={partTitle(i, parts.length)}
        />
      ))}
      <Section title={t.lessonFiles.report}>
        <LoadState query={report}>{(data) => <ReportBody view={data} />}</LoadState>
      </Section>
      <LessonPages lessonId={view.lesson_id} />
      <LessonFiles studentId={studentId} reportId={reportId} files={view.files} />
      <LessonResources studentId={studentId} lessonId={view.lesson_id} quiet />
    </>
  );
}
