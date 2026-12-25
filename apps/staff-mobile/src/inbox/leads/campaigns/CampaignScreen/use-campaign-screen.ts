import { broadcastErrorText, crmBroadcastQuery, invalidateKeys } from '@ab/client-core';
import type { BroadcastState } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';
import { t } from '@ab/mobile-kit';
import { backWithin } from '@/core/nav/back-within';
import { campaignCalls, campaignWrites } from '@/inbox/leads/campaigns/campaigns-api';
import { useCampaignsAccess } from '@/inbox/leads/campaigns/use-campaigns-access';
import { reportView } from './campaign-report';

/** A route id that is not a uuid reads nothing. */
const idSchema = z.uuid().catch('');

/** A campaign's report and the person's moves (pause, resume, cancel); offline writes fail. */
export function useCampaignScreen() {
  const id = idSchema.parse(useLocalSearchParams().id);
  const access = useCampaignsAccess();
  const client = useQueryClient();
  const detail = useQuery({
    ...crmBroadcastQuery(campaignCalls, id),
    enabled: access.read && id !== '',
  });
  const move = useMutation({
    mutationFn: campaignWrites.move.mutationFn,
    onSettled: (_o, _e, ask) => invalidateKeys(client, campaignWrites.move.staleKeys(ask)),
  });
  const c = detail.data;
  const go = (to: BroadcastState) =>
    c && move.mutate({ id, body: { from: c.state, to, version: c.version } });
  return {
    read: access.read,
    hint: access.names ? t.crm.campaigns.uncertainHint : t.crm.campaigns.review.countsOnly,
    detail,
    view: c ? reportView(c) : null,
    back: () => backWithin('/more/campaigns'),
    retry: () => void detail.refetch(),
    moves: {
      onPause: () => go('paused'),
      onResume: () => go('running'),
      onCancel: () => go('cancelled'),
    },
    error: move.error ? broadcastErrorText(move.error, t.crm.campaigns) : null,
  };
}
