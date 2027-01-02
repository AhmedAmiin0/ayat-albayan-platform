import { Module } from '@nestjs/common';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { TeachersModule } from '@/modules/people/teachers';
import { ReportsSharedModule } from '@/modules/reporting/reports';
import { TeacherJoin } from './join.service';
import { LegacyReportLinks } from './legacy.service';
import {
  LegacyReportLinkController,
  TeacherJoinController,
  TeacherJoinLinkController,
  TeacherMeetController,
} from './lesson-links.controller';
import { LessonLinksLimit } from './lesson-links.limit';
import { LessonLinksRepo } from './lesson-links.repo';
import { LessonLinksSettings } from './lesson-links.settings';
import { SameHourLinksRepo, SameHourModule } from './same-hour';
import { TeacherLessonLinks } from './teacher-lesson-links';

/**
 * The teacher's links of one lesson (teacher_lesson_v3 / _v4): the signed join link
 * GET /join/:token and the staff app's read of it GET /teacher/join-links/:token, the Meet
 * button's GET /meet/:token, the old report redirector's bridge GET /report-link/legacy/*, and the
 * issuer of the button tokens for the reminders and the new-student alert. No short links.
 */
@Module({
  imports: [ReportsSharedModule, TeachersModule, SameHourModule],
  controllers: [
    TeacherJoinController,
    TeacherJoinLinkController,
    TeacherMeetController,
    LegacyReportLinkController,
  ],
  providers: [
    RateLimitRepo,
    { provide: LessonLinksRepo, useClass: SameHourLinksRepo },
    LessonLinksSettings,
    LessonLinksLimit,
    TeacherJoin,
    LegacyReportLinks,
    TeacherLessonLinks,
  ],
  exports: [TeacherLessonLinks],
})
export class LessonLinksModule {}
