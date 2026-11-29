import type { LessonRecordingView } from '@ab/schedule';
import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { canManageMeeting } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.token';
import { meetingTarget } from './recording-target';
import { RecordingViews } from './recording-views';

/** GET /meetings/:id/recordings: any admin and the meeting's creator (migration 212's RLS rule). */
@Injectable()
export class MeetingRecordingListService {
  constructor(
    private readonly meetings: InternalMeetingsRepo,
    private readonly views: RecordingViews,
  ) {}

  /** 404 meeting_not_found, 403 anyone else. */
  async list(input: { user: AuthUser; id: string }): Promise<LessonRecordingView[]> {
    const meeting = await this.meetings.byId(input.id);
    if (!meeting) throw notFound('meeting_not_found');
    if (!canManageMeeting(input.user, meeting)) throw new ForbiddenException();
    return this.views.of(meetingTarget(meeting.id));
  }
}
