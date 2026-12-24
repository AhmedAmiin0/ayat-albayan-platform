import { Cartouche, PageHead, t } from '@ab/web-kit';
import { LeaveGate } from '@/features/teaching/schedule/stand-in/LeaveGate';
import { LeaveList } from './LeaveList';

/** Every leave with open lessons (docs/81 §5.2), the one with the next lesson first. */
export function LeaveListPage() {
  return (
    <>
      <PageHead>
        <Cartouche>{t.hr.standIn.web.title}</Cartouche>
      </PageHead>
      <LeaveGate>
        <LeaveList />
      </LeaveGate>
    </>
  );
}
