import { counted } from '@ab/core';
import { leaveNoticeData, type TimeOff } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { orFallback } from '@/common/infra/errors';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService } from '@/common/push/push.service';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { DaysOffBellRepo } from './days-off-bell.repo';

/**
 * Tells the office, once a leave, that days off hold booked lessons: the form promises whoever
 * enters them that the office decides (docs/83-hr.md §5.1). Nothing while the part is off.
 */
@Injectable()
export class DaysOffBell {
  constructor(
    private readonly gate: HrPartGate,
    private readonly repo: DaysOffBellRepo,
    private readonly push: PushService,
  ) {}

  /** Never throws: the days are saved, whether or not anybody could be told. */
  saved(off: TimeOff, actorId: string): Promise<void> {
    return orFallback(this.ring(off, actorId), undefined, 'days off notice');
  }

  private async ring({ id, teacher_id }: TimeOff, actorId: string): Promise<void> {
    if (!(await this.gate.on('leave_lessons'))) return;
    const waiting = await this.repo.waiting(id);
    if (waiting === 0) return;
    const [office, teacher] = await Promise.all([this.repo.office(), this.repo.nameOf(teacher_id)]);
    const { title, body } = ar.hr.standIn.officeNotice;
    await this.push.notifyProfiles({
      kind: 'meeting_invite',
      subject: `leave_lessons:${id}`,
      vars: {},
      wording: { title, body: counted(body, waiting).replace('{teacher}', teacher) },
      data: leaveNoticeData(id),
      profileIds: office.filter((profile) => profile !== actorId),
    });
  }
}
