import { Section, t } from '@ab/mobile-kit';
import { AskTimeSheet } from '@/lessons/options/AskTimeSheet';
import { RescheduleBody } from './RescheduleBody';
import type { RescheduleCardProps } from './RescheduleCard.types';
import { useRescheduleCard } from './use-reschedule-card';

/**
 * The lesson screen's last step (docs/72 Part 7 item 2): ask the teacher for another time, or
 * withdraw the request still waiting; the lesson keeps its time until it is answered.
 */
export function RescheduleCard({ lesson, student, now }: RescheduleCardProps) {
  const r = useRescheduleCard({ lesson, student, now });
  if (r.state.kind === 'none' && !r.said) return null;
  return (
    <Section title={t.portal.lessonScreen.reschedule}>
      <RescheduleBody
        lesson={lesson}
        student={student}
        now={now}
        view={{ state: r.state, clock: r.clock, said: r.said, busy: r.busy }}
        error={r.asking ? null : r.error}
        onAsk={r.open}
        onWithdraw={r.withdraw}
      />
      <AskTimeSheet
        lesson={lesson}
        student={student}
        open={r.asking}
        busy={r.busy}
        error={r.error}
        onClose={r.close}
        onSend={r.request}
      />
    </Section>
  );
}
