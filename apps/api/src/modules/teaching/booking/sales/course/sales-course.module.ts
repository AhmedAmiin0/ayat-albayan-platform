import { Module } from '@nestjs/common';
import { SubscriptionsModule } from '@/modules/finance/subscriptions';
import { BookingSharedModule } from '@/modules/teaching/booking/booking-shared.module';
import { CourseChangeModule } from '@/modules/teaching/booking/course-change.module';
import { CourseDraftEnv } from '@/modules/teaching/booking/sales/course-draft/course-draft.env';
import { CourseDrafts } from '@/modules/teaching/booking/sales/course-draft/course-draft.service';
import { AdminCourseController, SalesCourseController } from './sales-course.controller';
import { CourseViews } from './sales-course.view';

/** Course drafts have no routes of their own: only the sales controller saves them. */
@Module({
  imports: [BookingSharedModule, CourseChangeModule, SubscriptionsModule],
  controllers: [SalesCourseController, AdminCourseController],
  providers: [CourseDraftEnv, CourseDrafts, CourseViews],
})
export class SalesCourseModule {}
