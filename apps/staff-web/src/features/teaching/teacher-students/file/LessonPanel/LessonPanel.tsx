import { ChannelLessonBar, ListSkeleton, t } from '@ab/web-kit';
import { StudentChatLink } from '@/features/teaching/teacher-students/file/StudentChatLink';
import { LessonActions } from './LessonActions';
import { LessonDialogs } from './LessonDialogs';
import { LessonMaterials } from './LessonMaterials';
import { PanelRequests } from './PanelRequests';
import type { LessonPanelProps } from './LessonPanel.types';
import { useLessonPanel } from './use-lesson-panel';

/**
 * The top of her student file (docs/72 Part 7 item 7), in this order: the next lesson with its
 * way in, its actions (move, cancel), a family's pending requests, its materials, then the chat.
 */
export function LessonPanel(p: LessonPanelProps) {
  const v = useLessonPanel(p);
  return (
    <>
      <section aria-labelledby={v.headingId} className="mb-6 grid gap-3">
        <h2 id={v.headingId} className="font-display text-h3 font-bold">
          {t.teacherLessonPanel.title}
        </h2>
        {v.loading ? <ListSkeleton /> : <p className="font-semibold tabular-nums">{v.when}</p>}
        <ChannelLessonBar refs={v.refs} tz={p.tz} onJoin={v.join} />
        {v.next && (
          <LessonActions
            onMove={() => v.open('move')}
            onCancel={() => v.open('cancel')}
            closedReason={v.closedReason}
          />
        )}
        <PanelRequests studentId={p.studentId} tz={p.tz} serverNow={v.serverNow} onDone={v.done} />
        {v.notice && (
          <p role="status" className="text-sm text-ok">
            {v.notice}
          </p>
        )}
      </section>
      <LessonMaterials studentId={p.studentId} tz={p.tz} next={v.next} serverNow={v.serverNow} />
      <StudentChatLink studentId={p.studentId} />
      <LessonDialogs lesson={v.next} dialog={v.dialog} tz={p.tz} open={v.open} done={v.done} />
    </>
  );
}
