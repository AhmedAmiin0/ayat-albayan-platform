import { Injectable } from '@nestjs/common';
import { InternalMeetingsService } from './internal-meetings.service';
import { MeetingCreateService } from '@/modules/teaching/classroom/meetings/schedule/meeting-create.service';
import { MeetingListService } from '@/modules/teaching/classroom/meetings/schedule/meeting-list.service';

/** The staff routes' services (one injectable, so the controller stays at ≤ 3 params). */
@Injectable()
export class InternalMeetingRoutes {
  constructor(
    readonly creates: MeetingCreateService,
    readonly lists: MeetingListService,
    readonly meetings: InternalMeetingsService,
  ) {}
}
