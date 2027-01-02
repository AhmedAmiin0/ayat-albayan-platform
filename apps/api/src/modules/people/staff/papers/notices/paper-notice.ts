import { staffPapersNoticeData } from '@ab/shared';
import type { PushTarget } from '@/common/push/push.service';

type PaperNotice = Required<Pick<PushTarget, 'subject' | 'wording' | 'profileIds'>> &
  Pick<PushTarget, 'data'>;

/**
 * A notice about papers: it opens the papers and names neither the person nor the kind
 * (docs/83-hr.md §6). It goes out as `meeting_invite`, a kind every installed app knows.
 */
export const paperNotice = (notice: PaperNotice): PushTarget => ({
  ...{ kind: 'meeting_invite', vars: {}, data: staffPapersNoticeData() },
  ...notice,
});
