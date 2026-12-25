import type { BroadcastDetail } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { outcomeLines, stateChip } from '@/inbox/leads/campaigns/campaign-words';

const C = t.crm.campaigns;
const LIVE: ReadonlySet<string> = new Set(['running', 'paused', 'held']);
const RESUMABLE: ReadonlySet<string> = new Set(['paused', 'held']);

/** What the phone report shows of a campaign; an unknown state reads closed and read-only. */
export function reportView(c: BroadcastDetail) {
  return {
    chip: stateChip(c),
    held: c.held_reason ? C.held.replace('{reason}', C.holdReasons[c.held_reason]) : null,
    lines: outcomeLines(c).map((p) => ({ key: p.key, text: `${p.label}: ${p.value}` })),
    canPause: c.state === 'running',
    canResume: RESUMABLE.has(c.state),
    canCancel: LIVE.has(c.state),
  };
}
