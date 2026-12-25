import { broadcastErrorText, crmBroadcastPreviewQuery } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { campaignCalls, campaignWrites, useCampaignWrite } from '@/features/crm/campaigns/api';
import type { ReviewStepProps } from './ReviewStep.types';
import { reviewView } from './review-view';

const C = t.crm.campaigns;

/** The counts the person confirms are the counts sent with the start (rule 9). */
export function useReviewStep({ campaign }: ReviewStepProps) {
  const preview = useQuery(crmBroadcastPreviewQuery(campaignCalls, campaign.id));
  const start = useCampaignWrite(campaignWrites.start);
  const test = useCampaignWrite(campaignWrites.test);
  const [asking, setAsking] = useState(false);
  const view = reviewView(preview.data);
  const failed = start.error ?? test.error;
  const seen = { total: view.total, left_out: preview.data?.left_out ?? {} };
  return {
    ...view,
    preview,
    asking,
    ask: () => setAsking(true),
    cancel: () => setAsking(false),
    confirmText: C.actions.confirmStart.replace('{n}', String(view.total)),
    canStart: view.total > 0 && !start.isPending,
    start: () =>
      start.mutate(
        { id: campaign.id, body: { version: campaign.version, seen } },
        { onSettled: () => setAsking(false), onError: () => void preview.refetch() },
      ),
    test: () => test.mutate(campaign.id),
    tested: test.isSuccess,
    testing: test.isPending,
    starting: start.isPending,
    error: failed ? broadcastErrorText(failed, C, { seen: view.total }) : null,
  };
}
