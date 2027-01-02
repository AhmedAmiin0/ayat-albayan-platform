import { waitingPaperNoticeData } from '@ab/shared';
import { localDateIn } from '@ab/time';
import { Injectable } from '@nestjs/common';
import { orFallback } from '@/common/infra/errors';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { PaperNoticesRepo } from '@/modules/people/staff/papers/store';
import { StaffClock } from '@/modules/people/staff/records';
import { paperNotice } from './paper-notice';

interface SentPaperNotice {
  memberId: string;
  /** Who sent it; nobody rings themselves. */
  actorId: string;
}

/** Tells the holders of `staff.papers` that a paper waits, once a day for each person who sends. */
@Injectable()
export class StaffPapersBell {
  constructor(
    private readonly push: PushService,
    private readonly notices: PaperNoticesRepo,
    private readonly clock: StaffClock,
  ) {}

  /** Never throws: the paper is in, whether or not anybody could be told. */
  sent(paper: SentPaperNotice): Promise<void> {
    return orFallback(this.ring(paper), undefined, 'sent paper notice');
  }

  private async ring({ memberId, actorId }: SentPaperNotice): Promise<void> {
    const [holders, { now, tz }] = await Promise.all([this.notices.holders(), this.clock.read()]);
    const subject = `staff_paper_sent:${memberId}:${localDateIn(now, tz)}`;
    const profileIds = holders.filter((id) => id !== actorId);
    const wording = ar.hr.papers.sent;
    const data = waitingPaperNoticeData();
    await this.push.notifyProfiles(paperNotice({ subject, wording, profileIds, data }));
  }
}
