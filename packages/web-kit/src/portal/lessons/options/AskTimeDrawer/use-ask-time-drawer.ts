import { useServerNow } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { bookableWindow, currentWeekStart, openingWeek } from '@ab/web-kit/schedule/slots';
import { useViewerTz } from '@ab/web-kit/lib/viewer-tz';
import { familySlotsQuery } from '@ab/web-kit/portal/api';
import type { AskTimeDrawerProps } from './AskTimeDrawer.types';

type Input = Pick<AskTimeDrawerProps, 'lesson' | 'student' | 'busy' | 'onSend'>;

export function useAskTimeDrawer({ lesson, student, busy, onSend }: Input) {
  const tz = useViewerTz();
  const now = useServerNow();
  const first = currentWeekStart(now, tz);
  const [week, setWeek] = useState(() => openingWeek(lesson.starts_at, { first, tz }));
  const [startsAt, setStartsAt] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const range = bookableWindow(week, now, tz) ?? { from: now, to: now };
  const ids = { studentId: student.id, lessonId: lesson.id };
  const window = { from: range.from.toISOString(), to: range.to.toISOString() };
  const slots = useQuery(familySlotsQuery({ ...ids, ...window }));
  return {
    week,
    first,
    setWeek,
    note,
    setNote,
    read: { data: slots.data?.slots.map((s) => ({ ...s, conflicts: [] })), isError: slots.isError },
    grid: { value: startsAt, onPick: (slot: { starts_at: string }) => setStartsAt(slot.starts_at) },
    sendOff: busy || startsAt === null,
    send: () => startsAt && onSend({ startsAt, note: note.trim() }),
  };
}
