import { Module } from '@nestjs/common';
import { TeachersModule } from '@/modules/people/teachers';
import { BookingSharedModule } from '@/modules/teaching/booking/booking-shared.module';
import { SchedulingModule } from '@/modules/teaching/scheduling';
import { ConflictContext } from './conflict-context';
import { SlotsService } from './slots.service';
import { WeeklySlotsService } from './weekly';

/** The slot grids alone, so the booking module re-exports just them to the portal. */
@Module({
  imports: [BookingSharedModule, TeachersModule, SchedulingModule],
  providers: [ConflictContext, SlotsService, WeeklySlotsService],
  exports: [SlotsService, WeeklySlotsService],
})
export class SlotsModule {}
