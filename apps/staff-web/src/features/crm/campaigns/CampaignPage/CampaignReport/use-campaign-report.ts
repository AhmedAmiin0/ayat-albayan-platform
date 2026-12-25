import { broadcastErrorText } from '@ab/client-core';
import type { BroadcastState } from '@ab/shared';
import { t, usePermissions } from '@ab/web-kit';
import {
  campaignWrites,
  outcomeSegments,
  stateStyle,
  stateWord,
  useCampaignWrite,
} from '@/features/crm/campaigns/api';
import type { CampaignReportProps } from './CampaignReport.types';
import { heldText, movesOf, waitingText } from './report-view';

/** The report: its state, why it waits or was held, its results and the person's moves. */
export function useCampaignReport({ campaign: c }: CampaignReportProps) {
  const { can } = usePermissions();
  const move = useCampaignWrite(campaignWrites.move);
  const go = (to: BroadcastState) =>
    move.mutate({ id: c.id, body: { from: c.state, to, version: c.version } });
  const held = heldText(c);
  return {
    ...movesOf(c),
    state: { label: stateWord(c.state), ...stateStyle(c.state) },
    held,
    waiting: waitingText(c),
    segments: outcomeSegments(c.outcomes),
    names: can('inbox.read'),
    resume: () => go('running'),
    pause: () => go('paused'),
    cancel: () => go('cancelled'),
    busy: move.isPending,
    error: move.error ? broadcastErrorText(move.error, t.crm.campaigns) : null,
  };
}
