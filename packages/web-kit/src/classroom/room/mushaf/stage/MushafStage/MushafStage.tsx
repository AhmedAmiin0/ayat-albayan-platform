import { t } from '@ab/web-kit/lib/i18n/i18n';
import { FollowBanner } from '@ab/web-kit/classroom/room/mushaf/panel/FollowBanner';
import { GuardianWatch } from '@ab/web-kit/classroom/room/mushaf/panel/GuardianWatch';
import { StudentTools } from '@ab/web-kit/classroom/room/mushaf/panel/StudentTools';
import { TeacherTools } from '@ab/web-kit/classroom/room/mushaf/panel/TeacherTools';
import { MarkLegend } from '@ab/web-kit/classroom/room/mushaf/stage/MarkLegend';
import { MushafToolbar } from '@ab/web-kit/classroom/room/mushaf/stage/MushafToolbar';
import { PageStatus } from '@ab/web-kit/classroom/room/mushaf/stage/PageStatus';
import { PageText } from '@ab/web-kit/classroom/room/mushaf/stage/PageText';
import type { MushafStageProps } from './MushafStage.types';
import { useMushafStage } from './use-mushaf-stage';

/**
 * The shared page in place of the room's stage: toolbar, the page in its frame, and the
 * viewer's own column (the teacher's tools, the student's tools, the guardian's status line).
 */
export function MushafStage(props: MushafStageProps) {
  const s = useMushafStage(props);
  return (
    <section
      data-testid="mushaf-stage"
      data-page={s.page}
      data-ready={s.ready}
      aria-label={t.mushaf.stage}
      aria-busy={!s.ready}
      className="flex min-h-full w-full flex-col gap-3 lg:flex-row"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <MushafToolbar room={props.room} />
        <FollowBanner room={props.room} />
        <div className="flex flex-1 flex-col gap-4 rounded-lg border border-gold-soft bg-page px-4 py-5 shadow-page sm:px-10">
          {s.text ? (
            <PageText key={s.text.p} room={props.room} pen={s.pen} page={s.text} />
          ) : (
            <PageStatus failed={s.failed} onRetry={s.retry} />
          )}
          <div className="mt-auto flex flex-col items-center gap-2">
            <MarkLegend />
            <p className="text-center text-2xs text-ink-3">{t.mushaf.credit}</p>
          </div>
        </div>
      </div>
      <aside className="flex shrink-0 flex-col gap-3 empty:hidden lg:w-72">
        <TeacherTools room={props.room} pen={s.pen} page={s.text} />
        <StudentTools room={props.room} pen={s.pen} />
        <GuardianWatch room={props.room} page={s.text} />
      </aside>
    </section>
  );
}
