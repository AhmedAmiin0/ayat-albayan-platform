import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { BookingSharedModule } from '@/modules/teaching/booking/booking-shared.module';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { LessonPlacesController } from './lesson-places.controller';
import { LessonPlaceGuard } from './lesson-places.guard';
import { LessonPlacesRepo } from './lesson-places.repo';
import { LessonPlaceDeps, LessonPlaces } from './lesson-places.service';

@Module({
  imports: [BookingSharedModule, SchedulingModule, TeachersModule],
  controllers: [LessonPlacesController],
  providers: [LessonPlaces, LessonPlaceDeps, LessonPlaceGuard, LessonPlacesRepo],
})
export class LessonPlacesModule {}
