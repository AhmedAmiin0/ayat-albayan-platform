import { AskTimeDrawer, Card, SectionHeader, t } from '@ab/web-kit';
import { RescheduleBody } from './RescheduleBody';
import type { Props } from './RescheduleCard.types';
import { useRescheduleCard } from './use-reschedule-card';

/**
 * The lesson screen's last step (docs/72 Part 7 item 2): ask the teacher for another time, or
 * withdraw the request still waiting; the lesson keeps its time until it is answered.
 */
export function RescheduleCard({ student, lesson, now }: Props) {
  const r = useRescheduleCard({ student, lesson, now });
  if (r.state.kind === 'none' && !r.said) return null;
  return (
    <Card asChild className="grid gap-3 p-4 sm:p-5">
      <section aria-labelledby={r.titleId}>
        <SectionHeader title={t.portal.lessonScreen.reschedule} id={r.titleId} />
        <RescheduleBody
          state={r.state}
          asked={r.asked}
          said={r.said}
          error={r.asking ? null : r.action.error}
          busy={r.action.busy}
          onAsk={r.open}
          onWithdraw={r.withdraw}
        />
        {r.asking && (
          <AskTimeDrawer
            lesson={lesson}
            student={student}
            busy={r.action.busy}
            error={r.action.error}
            onClose={r.close}
            onSend={r.request}
          />
        )}
      </section>
    </Card>
  );
}
