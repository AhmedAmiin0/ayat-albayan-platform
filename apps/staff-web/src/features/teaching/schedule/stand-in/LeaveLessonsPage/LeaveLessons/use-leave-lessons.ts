import { coverListQuery } from '@ab/client-core';
import type { CoverList, CoverRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, call } from '@ab/web-kit';
import { rowStates, type StandInPerson } from '@/features/teaching/schedule/stand-in/decisions';
import type { LeaveLessonsProps, RowActions } from './LeaveLessons.types';
import { saveSummary } from './save-summary';
import { useReaderClock } from './use-reader-clock';
import { useRowDrafts } from './use-row-drafts';
import { useSaveDecisions } from './use-save-decisions';

/** A sheet open over one lesson: its new time, or its stand-in. */
interface OpenSheet {
  kind: 'time' | 'teacher';
  row: CoverRow;
}

const isMissing = (error: unknown): boolean => error instanceof ApiError && error.status === 404;

/** The lessons of one leave with a choice each; nothing is sent before «save». */
export function useLeaveLessons({ timeOffId }: LeaveLessonsProps) {
  const list = useQuery(coverListQuery(call, { kind: 'leave', timeOffId }));
  const clock = useReaderClock();
  const { drafts, choose, pick, forget } = useRowDrafts();
  const save = useSaveDecisions(forget);
  const [sheet, setSheet] = useState<OpenSheet | null>(null);
  const [moved, setMoved] = useState<string | null>(null);
  const states = rowStates(list.data?.rows ?? [], { drafts, timeOffId });
  const ready = states.filter((s) => s.decision !== null);
  const shown = new Set(states.map((s) => s.row.lesson.id));
  const actions: RowActions = {
    onChoose: (row, choice) => {
      choose(row, choice);
      save.clear(row.lesson.id);
    },
    onPickTime: (row) => setSheet({ kind: 'time', row }),
    onPickTeacher: (row) => setSheet({ kind: 'teacher', row }),
  };
  return {
    list,
    isEmpty: ({ rows }: CoverList) => rows.length === 0,
    missing: isMissing(list.error),
    table: { states, clock, outcomes: save.outcomes, actions },
    summary: saveSummary({ sent: save.sent, outcomes: save.outcomes, shown, clock }),
    bar: { ready, busy: save.busy, onSave: () => save.send(ready) },
    leaving: save.busy || states.some((s) => s.touched),
    sheet,
    closeSheet: () => setSheet(null),
    onPerson: (row: CoverRow, person: StandInPerson) => {
      pick(row, person);
      save.clear(row.lesson.id);
      setSheet(null);
    },
    moved,
    onMoved: (message: string) => {
      setMoved(message);
      setSheet(null);
    },
    clearMoved: () => setMoved(null),
  };
}
