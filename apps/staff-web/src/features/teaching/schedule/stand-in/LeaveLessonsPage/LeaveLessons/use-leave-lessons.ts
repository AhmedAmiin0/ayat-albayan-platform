import { coverListQuery } from '@ab/client-core';
import type { CoverList, CoverRow } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useRef } from 'react';
import { ApiError, call, useLostFocus } from '@ab/web-kit';
import { rowStates } from '@/features/teaching/schedule/stand-in/decisions';
import { usePartOff } from '@/features/teaching/schedule/stand-in/use-part-off';
import type { LeaveLessonsProps, RowActions } from './LeaveLessons.types';
import { isSent } from './row-outcome';
import { saveSummary } from './save-summary';
import { useReaderClock } from './use-reader-clock';
import { useRowDrafts } from './use-row-drafts';
import { useRowSheets } from './use-row-sheets';
import { useSaveDecisions } from './use-save-decisions';

const isMissing = (error: unknown): boolean => error instanceof ApiError && error.status === 404;
const rowsOf = (list: CoverList | undefined): CoverRow[] => list?.rows ?? [];

/** The lessons of one leave with a choice each; nothing is sent before «save». */
export function useLeaveLessons({ timeOffId }: LeaveLessonsProps) {
  const list = useQuery(coverListQuery(call, { kind: 'leave', timeOffId }));
  usePartOff(list.error);
  // A leave that is gone has no lessons to decide, whatever was read of it before.
  const missing = isMissing(list.error);
  const clock = useReaderClock();
  const { drafts, choose, pick, forget } = useRowDrafts();
  const save = useSaveDecisions(forget);
  const { sheet, ...sheets } = useRowSheets({ pick, save });
  const report = useRef<HTMLElement>(null);
  useLostFocus(report, save.busy);
  // A booked move is told by its toast, and whoever goes down the list keeps the place in it.
  useLostFocus(report, sheet !== null, { preventScroll: sheets.moved !== null });
  const states = rowStates(missing ? [] : rowsOf(list.data), { drafts, timeOffId });
  const open = states.filter(({ row }) => !isSent(save.outcomes[row.lesson.id]));
  const ready = open.filter((s) => s.decision !== null);
  const shown = new Set(states.map((s) => s.row.lesson.id));
  const summary = saveSummary({ sent: save.sent, outcomes: save.outcomes, shown, clock });
  const actions: RowActions = {
    onChoose: (row, choice) => {
      choose(row, choice);
      save.clear(row.lesson.id);
    },
    onPickTime: sheets.openTime,
    onPickTeacher: sheets.openTeacher,
  };
  return {
    list,
    missing,
    isEmpty: ({ rows }: CoverList) => rows.length === 0,
    table: { states, clock, outcomes: save.outcomes, actions, round: save.round },
    report: { summary, ref: report },
    bar: { ready, total: open.length, summary, busy: save.busy, onSave: () => save.send(ready) },
    leaving: save.busy || states.some((s) => s.touched),
    sheet: missing ? null : sheet,
    sheets,
  };
}
