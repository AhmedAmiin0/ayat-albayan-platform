import { Link } from '@tanstack/react-router';
import { buttonVariants, Cartouche, HeadActions, PageHead, t } from '@ab/web-kit';
import { NewMeetingMenu } from '@/features/teaching/meetings';
import { ScheduleCounts } from '@/features/teaching/schedule/ScheduleCounts';
import { SyncScheduleButton } from '@/features/teaching/schedule/SyncScheduleButton';
import type { ScheduleHeadProps } from './ScheduleHead.types';

export function ScheduleHead({ shown, onNotice }: ScheduleHeadProps) {
  return (
    <PageHead>
      <Cartouche>{t.schedule.title}</Cartouche>
      {shown && <ScheduleCounts shown={shown} />}
      {/* Booking is the page's one filled primary; other entries live elsewhere. */}
      <HeadActions
        primary={
          <Link to="/admin/book" className={buttonVariants()}>
            {t.schedule.book}
          </Link>
        }
        more={
          <>
            <SyncScheduleButton onDone={onNotice} />
            <div className="max-sm:hidden">
              <NewMeetingMenu variant="secondary" />
            </div>
          </>
        }
      />
    </PageHead>
  );
}
