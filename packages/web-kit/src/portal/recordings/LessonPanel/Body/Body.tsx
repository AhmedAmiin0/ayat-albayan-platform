import { LessonHead, ReportBlock } from '@ab/web-kit/portal/recordings/LessonHead';
import { LessonParts } from '@ab/web-kit/portal/recordings/LessonParts';
import { PortalFileList } from '@ab/web-kit/portal/recordings/PortalFileList';
import type { Props } from './Body.types';

export function Body({ view, student, onOpenReport }: Props) {
  return (
    <div className="grid gap-4">
      <LessonHead view={view} student={student} level={2} />
      {/* Narrow: recording, report, files (the app's order). Wide: the recording over its files
          at the start, the report's lines beside them at the end. */}
      <div className="grid content-start items-start gap-5 @xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="empty:hidden @xl:col-start-1">
          <LessonParts student={student} recordings={view.recordings} />
        </div>
        {view.report_id && (
          <div className="grid gap-4 @xl:col-start-2 @xl:row-span-2 @xl:row-start-1">
            <ReportBlock reportId={view.report_id} onOpenReport={onOpenReport} />
          </div>
        )}
        <div className="@xl:col-start-1">
          <PortalFileList studentId={student.id} reportId={view.report_id} files={view.files} />
        </div>
      </div>
    </div>
  );
}
