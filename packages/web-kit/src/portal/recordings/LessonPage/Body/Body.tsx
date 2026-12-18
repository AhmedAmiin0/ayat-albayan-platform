import { Card } from '@ab/web-kit/components/ui/surface/Card';
import { LessonHead, ReportBlock } from '@ab/web-kit/portal/recordings/LessonHead';
import { PortalFileList } from '@ab/web-kit/portal/recordings/PortalFileList';
import { LessonParts } from '@ab/web-kit/portal/recordings/LessonParts';
import { Suspense } from 'react';
import { CARD } from './body.helpers';
import { LazyLessonBookPages } from '@ab/web-kit/portal/book-pages/lesson-book-pages.lazy';
import type { Props } from './Body.types';

export function Body({ view, student, onOpenReport }: Props) {
  return (
    <>
      <LessonHead view={view} student={student} level={1} />
      <div className="grid grid-cols-1 items-start gap-4 @3xl:grid-cols-2">
        <div className="grid grid-cols-1 gap-4">
          {view.recordings.length > 0 && (
            <Card className={CARD}>
              <LessonParts student={student} recordings={view.recordings} />
            </Card>
          )}
          {view.report_id && (
            <Card className={CARD}>
              <ReportBlock reportId={view.report_id} onOpenReport={onOpenReport} />
            </Card>
          )}
        </div>
        <Card className={CARD}>
          <PortalFileList studentId={student.id} reportId={view.report_id} files={view.files} />
        </Card>
      </div>
      <Suspense fallback={null}>
        <LazyLessonBookPages lessonId={view.lesson_id} />
      </Suspense>
    </>
  );
}
