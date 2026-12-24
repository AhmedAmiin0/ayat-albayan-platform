import { Cartouche, PageHead, t } from '@ab/web-kit';
import { LeaveGate } from '@/features/teaching/schedule/stand-in/LeaveGate';
import { LeaveLessons } from './LeaveLessons';
import type { LeaveLessonsPageProps } from './LeaveLessonsPage.types';

/** One leave: a decision for each of its lessons (docs/81 §5, the LeaveLessons board). */
export function LeaveLessonsPage({ timeOffId }: LeaveLessonsPageProps) {
  return (
    <>
      <PageHead>
        <Cartouche>{t.hr.standIn.web.title}</Cartouche>
      </PageHead>
      <LeaveGate>
        <LeaveLessons timeOffId={timeOffId} />
      </LeaveGate>
    </>
  );
}
