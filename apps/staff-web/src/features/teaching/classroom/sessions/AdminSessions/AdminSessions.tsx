import type { LessonView } from '@ab/schedule';
import { dateText } from '@ab/time';
import { SESSION_GROUPS, type SessionGroup, useServerNow } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { TableBox } from '@/components/data-table/TableBox';
import {
  Cartouche,
  EmptyState,
  FormAlert,
  PageHead,
  ListSkeleton,
  TabPanel,
  Tabs,
  type TabOption,
  t,
  locale,
  useJoinWindow,
  adminDayQuery,
  dayAround,
  useNow,
  viewerZone,
} from '@ab/web-kit';
import { InternalMeetingsList } from '@/features/teaching/meetings/internal/InternalMeetingsList';
import { NewMeetingMenu } from '@/features/teaching/meetings/NewMeetingMenu';
import { SessionCard } from '@/features/teaching/classroom/sessions/SessionCard';
import { groupSessions } from '@/features/teaching/classroom/sessions/sessions';
import type { AdminSessionsProps } from './AdminSessions.types';
import { DaySwitcher } from './DaySwitcher';
import type { ClassroomsTab } from './classrooms-tab.schemas';

// The day in the UI language with Western digits, not English.
const DAY = { weekday: 'long', day: 'numeric', month: 'long' } as const;
const dayText = (iso: string): string => dateText(new Date(iso), { tz: viewerZone(), locale }, DAY);
const TABS_ID = 'classrooms';
const TABS: TabOption<ClassroomsTab>[] = [
  { value: 'lessons', label: t.classroom.admin.tabs.lessons },
  { value: 'meetings', label: t.classroom.admin.tabs.meetings },
];

function Group({ group, lessons }: { group: SessionGroup; lessons: LessonView[] }) {
  const id = `sessions-${group}`;
  return (
    <section aria-labelledby={id} className="grid content-start gap-2.5">
      <h3 id={id} className="flex items-baseline gap-2 text-base font-bold">
        {t.classroom.admin.groups[group]}
        <span className="text-sm font-normal text-ink-3 tabular-nums">{lessons.length}</span>
      </h3>
      {lessons.length === 0 ? (
        <p className="rounded-md border border-dashed border-rule px-4 py-3 text-sm text-ink-3">
          {t.classroom.admin.groupEmpty[group]}
        </p>
      ) : (
        <ul className="grid gap-2.5">
          {lessons.map((l) => (
            <SessionCard key={l.id} lesson={l} group={group} />
          ))}
        </ul>
      )}
    </section>
  );
}

function sessionsBody(
  lessons: { isError: boolean; isSuccess: boolean },
  groups: Record<SessionGroup, LessonView[]>,
  none: boolean,
): ReactNode {
  if (lessons.isError) return <FormAlert>{t.common.error}</FormAlert>;
  if (!lessons.isSuccess) return <ListSkeleton />;
  if (none) return <EmptyState title={t.classroom.admin.empty} />;
  return SESSION_GROUPS.map((g) => <Group key={g} group={g} lessons={groups[g]} />);
}

/** A day's lessons in now, upcoming and ended groups, or the internal meetings, one per tab. */
export function AdminSessions({ actions, tab = 'lessons', onTab }: AdminSessionsProps) {
  const [offset, setOffset] = useState(0);
  const now = useNow();
  const win = useJoinWindow();
  const day = dayAround(useServerNow(), offset);
  const lessons = useQuery(adminDayQuery(day));
  const groups = groupSessions(lessons.data ?? [], now, win);
  const none = SESSION_GROUPS.every((g) => groups[g].length === 0);
  const body = sessionsBody(lessons, groups, none);
  return (
    <section aria-label={t.classroom.admin.title} className="flex flex-1 flex-col">
      <PageHead>
        <Cartouche>{t.classroom.admin.title}</Cartouche>
        <div data-slot="header-actions" className="ms-auto flex flex-wrap items-center gap-2.5">
          {actions}
          <NewMeetingMenu />
        </div>
      </PageHead>
      <Tabs
        label={t.classroom.admin.tabs.label}
        tabs={TABS}
        value={tab}
        onChange={(v) => onTab?.(v)}
        idPrefix={TABS_ID}
      />
      <TabPanel idPrefix={TABS_ID} value={tab}>
        {tab === 'lessons' ? (
          <>
            <DaySwitcher offset={offset} onOffset={setOffset} day={dayText(day.from)} />
            <TableBox center={lessons.isSuccess && none} className="gap-6 border-0 p-0.5">
              {body}
            </TableBox>
          </>
        ) : (
          <InternalMeetingsList />
        )}
      </TabPanel>
    </section>
  );
}
