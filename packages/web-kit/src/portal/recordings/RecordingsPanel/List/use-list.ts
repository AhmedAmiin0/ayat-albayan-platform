import { hasVideo, partIdsByLesson, recordingMonths } from '@ab/client-core';
import { useRef, useState } from 'react';
import { useNowPlaying } from '@ab/web-kit/lesson-files/use-now-playing';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MonthRows, Props } from './List.types';
import { bringIntoView, firstParts, monthName } from './list.helpers';

const F = t.lessonFiles;

export function useList({ data, student }: Pick<Props, 'data' | 'student'>) {
  const rows = firstParts(data.items);
  const [picked, setPicked] = useState<string | null>(rows[0]?.lesson_id ?? null);
  const card = useRef<HTMLDivElement>(null);
  const playing = useNowPlaying();
  const ids = partIdsByLesson(data.items);
  const marks = hasVideo(data.items);
  const months: MonthRows[] = recordingMonths(rows, student.tz).map(({ month, rows: list }) => ({
    month,
    name: monthName(month),
    rows: list,
  }));
  return {
    empty: rows.length === 0,
    emptyText: `${F.emptyShared.replace('{name}', student.name)} ${F.emptyNote}`,
    hint: marks ? t.familyFiles.mixedHint : F.recordingsHint,
    picked,
    card,
    marks,
    months,
    partsOf: (lessonId: string) => ids.get(lessonId)?.length ?? 1,
    isPlaying: (lessonId: string) => ids.get(lessonId)?.some((id) => id === playing) ?? false,
    pick: (lessonId: string) => {
      setPicked(lessonId);
      bringIntoView(card.current);
    },
  };
}
