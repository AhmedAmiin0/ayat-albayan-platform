import { LEFT_OUT_REASONS, type BroadcastPreview } from '@ab/shared';
import { t } from '@ab/web-kit';
import { reachText } from '@/features/crm/campaigns/api';

const C = t.crm.campaigns;

/** What the review shows of the counts; before they answer, nothing and no start. */
export function reviewView(seen: BroadcastPreview | undefined) {
  if (!seen) return { total: 0, reach: '', reasons: [], countsOnly: true, body: null };
  return {
    total: seen.total,
    reach: reachText(seen.total, seen.left_out),
    reasons: LEFT_OUT_REASONS.flatMap((r) => {
      const n = seen.left_out[r] ?? 0;
      return n > 0 ? [{ key: r, text: `${C.reasons[r]}: ${n}` }] : [];
    }),
    countsOnly: seen.counts_only,
    body: seen.body,
  };
}
