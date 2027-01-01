import { t } from '@ab/web-kit/lib/i18n/i18n';
import { MarksList } from '@ab/web-kit/classroom/room/mushaf/panel/MarksList';
import { PermSwitches } from '@ab/web-kit/classroom/room/mushaf/panel/PermSwitches';
import { ToolPicker } from '@ab/web-kit/classroom/room/mushaf/panel/ToolPicker';
import type { TeacherToolsProps } from './TeacherTools.types';
import { useTeacherTools } from './use-teacher-tools';

/**
 * The leader's column: what the students see now, the teaching tool, the students' permissions
 * and the lesson's marks.
 */
export function TeacherTools(props: TeacherToolsProps) {
  const tt = useTeacherTools(props);
  if (!tt.leads) return null;
  return (
    <>
      <p role="status" data-testid="mushaf-share-note" className="text-xs text-ink-2">
        {t.mushaf.share.note}
      </p>
      <section
        aria-labelledby={tt.titleId}
        className="flex flex-col gap-2 rounded-lg border border-rule bg-page p-4"
      >
        <h2 id={tt.titleId} className="text-sm font-bold text-ink">
          {t.mushaf.tools.title}
        </h2>
        <ToolPicker room={props.room} pen={props.pen} />
        <p className="text-2xs text-ink-3">{t.mushaf.hint}</p>
        <p className="text-2xs text-ink-3">{t.bookRoom.slideHint}</p>
      </section>
      <PermSwitches room={props.room} />
      <MarksList room={props.room} page={props.page} />
    </>
  );
}
