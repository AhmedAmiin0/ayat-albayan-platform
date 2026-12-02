import { counted } from '@ab/core';
import type { LessonView } from '@ab/schedule';
import { weekWindowIn, zonedPartsIn } from '@ab/time';
import { useQuery } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import {
  Cartouche,
  EmptyState,
  PageHead,
  Toast,
  ListSkeleton,
  currentWeekStart,
  t,
  useNow,
  useViewerTz,
  cn,
} from '@ab/web-kit';
import { WeekGrid } from '@/features/teaching/schedule';
import { useFollowingDay } from '@/lib/time/use-following-day';
import { myLessonsQuery, teacherMeQuery } from '@/features/teaching/teacher/api';
import { LoadRetry } from '@/features/teaching/teacher/LoadRetry';
import { LessonDrawer } from './LessonDrawer';
import { WeekNav } from './WeekNav';

/** The teacher's own lessons on her week (R-TCH-03, R-SCH-08, docs/34), same grid as admin's. */
export function MyWeek({ toggle }: { toggle?: ReactNode }) {
  const now = useNow();
  const tz = useViewerTz();
  const thisWeek = currentWeekStart(now, tz);
  const today = zonedPartsIn(now, tz).date;
  const [week, setWeek] = useFollowingDay(thisWeek);
  const me = useQuery(teacherMeQuery);
  const lessons = useQuery(myLessonsQuery(weekWindowIn(week, tz)));
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const open = lessons.data?.find((l) => l.id === openId);
  const count = lessons.data?.length ?? 0;

  return (
    <>
      <PageHead>
        <Cartouche>{t.teacherNav.calendar}</Cartouche>
        {count > 0 && (
          <span className="text-sm text-ink-3 tabular-nums">
            {counted(t.schedule.lessonCount, count)}
          </span>
        )}
        {toggle}
      </PageHead>
      <WeekNav week={week} thisWeek={thisWeek} onWeek={setWeek} />
      <Body lessons={lessons} week={week} today={today} onOpen={(l) => setOpenId(l.id)} />
      <LessonDrawer
        lesson={open}
        me={me.data}
        tz={tz}
        onClose={() => setOpenId(null)}
        onDone={setNotice}
      />
      {notice && <Toast message={notice} onDismiss={() => setNotice(null)} />}
    </>
  );
}

interface BodyProps {
  lessons: {
    data?: LessonView[] | undefined;
    isError: boolean;
    isPlaceholderData: boolean;
    refetch: () => unknown;
  };
  week: string;
  today: string;
  onOpen: (lesson: LessonView) => void;
}

/** Data first (docs/48): a failed 30 s poll keeps the grid; the error shows only with no data. */
function Body({ lessons, week, today, onOpen }: BodyProps) {
  if (!lessons.data) {
    return lessons.isError ? <LoadRetry onRetry={lessons.refetch} /> : <ListSkeleton />;
  }
  if (lessons.data.length === 0) {
    return <EmptyState title={t.teacherDash.noLessonsWeek}>{t.teacherDash.emptyHint}</EmptyState>;
  }
  return (
    <div
      aria-busy={lessons.isPlaceholderData || undefined}
      className={cn(lessons.isPlaceholderData && 'opacity-60')}
    >
      <WeekGrid week={week} today={today} lessons={lessons.data} onOpen={onOpen} />
    </div>
  );
}
