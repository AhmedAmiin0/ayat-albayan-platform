import { broadcastStateSchema, type BroadcastMove, type BroadcastRow } from '@ab/shared';
import { z } from 'zod';
import { useNavigate } from '@tanstack/react-router';
import { dateClockText } from '@ab/time';
import { t, useClock, useViewerTz, type RowMenuItem } from '@ab/web-kit';
import {
  campaignWrites,
  outcomeSegments,
  stateStyle,
  stateWord,
  useCampaignWrite,
} from '@/features/crm/campaigns/api';
import type { CampaignRowProps } from './CampaignRow.types';

const FIELDS = { day: 'numeric', month: 'short' } as const;
const A = t.crm.campaigns.actions;

/**
 * The person's moves from each state in a row menu; held and done are the job's own. A cancel is
 * final, so it is only offered on the campaign's page, behind a confirm.
 */
const MOVES = z
  .record(broadcastStateSchema, z.array(broadcastStateSchema).readonly())
  .readonly()
  .decode({
    draft: [],
    scheduled: ['draft'],
    running: ['paused'],
    paused: ['running'],
    held: ['running'],
    done: [],
    cancelled: [],
  });

/** Each move by the word of its button. */
const MOVE_WORD = z.record(broadcastStateSchema, z.string()).readonly().decode({
  draft: A.unschedule,
  scheduled: A.schedule,
  running: A.resume,
  paused: A.pause,
  held: A.resume,
  done: A.resume,
  cancelled: A.cancel,
});

/** One row: its words, its bar and its menu (copy, pause or resume, cancel). */
export function useCampaignRow({ row, onOpen }: CampaignRowProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const navigate = useNavigate();
  const copy = useCampaignWrite(campaignWrites.create);
  const move = useCampaignWrite(campaignWrites.move);
  const moveTo = (r: BroadcastRow, to: BroadcastMove['to']): RowMenuItem => ({
    id: to,
    label: MOVE_WORD[to],
    onSelect: () => move.mutate({ id: r.id, body: { from: r.state, to, version: r.version } }),
  });
  const items: RowMenuItem[] = [
    {
      id: 'copy',
      label: A.copy,
      onSelect: () =>
        copy.mutate(
          { copy_of: row.id },
          { onSuccess: ({ id }) => void navigate({ to: '/admin/campaigns/$id', params: { id } }) },
        ),
    },
    ...MOVES[row.state].map((to) => moveTo(row, to)),
  ];
  return {
    open: () => onOpen(row.id),
    state: { label: stateWord(row.state), ...stateStyle(row.state) },
    reach: row.people_total === null ? '—' : String(row.people_total),
    segments: outcomeSegments(row.outcomes),
    created: dateClockText(new Date(row.created_at), clock, FIELDS),
    items,
    menuLabel: t.common.rowActions.replace('{name}', row.name),
  };
}
