import { bookingRoutes } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { clientRequest } from './core/booking.payload';
import { BookingService } from './core/booking.service';
import { SlotsService } from './plan/slots.service';
import { WeeklySlotsService } from './plan/weekly';
import { TeacherOptionsService } from './teacher/teacher-options.service';

type Input<K extends keyof typeof bookingRoutes> = RouteInputOf<(typeof bookingRoutes)[K]>;

/** Booking wizard API (R-SCH-06, R-SCH-04, R-LEAD-06; docs/10 §5 #12–14). Admin only. */
@ApiBearerAuth()
@Controller()
export class BookingController {
  constructor(
    private readonly teachers: TeacherOptionsService,
    private readonly slotsService: SlotsService,
    private readonly booking: BookingService,
    private readonly weekly: WeeklySlotsService,
  ) {}

  @Route(bookingRoutes.teachers)
  teacherOptions(@RouteInput() { query }: Input<'teachers'>) {
    return this.teachers.list(query);
  }

  @Route(bookingRoutes.slots)
  slots(@RouteInput() { query }: Input<'slots'>) {
    return this.slotsService.slots(query);
  }

  @Route(bookingRoutes.outsideSlots)
  outsideSlots(@RouteInput() { query }: Input<'outsideSlots'>) {
    return this.slotsService.outside(query);
  }

  /** The lesson days picker (docs/75): each weekday's times over the course's weeks. */
  @Route(bookingRoutes.weeklySlots)
  weeklySlots(@RouteInput() { query }: Input<'weeklySlots'>) {
    return this.weekly.weekly(query);
  }

  @Route(bookingRoutes.check)
  @HttpCode(200)
  async check(@RouteInput() { body }: Input<'check'>) {
    return { conflicts: await this.booking.check(body) };
  }

  @Route(bookingRoutes.book)
  book(@RouteInput() { body }: Input<'book'>, @CurrentUser() user: AuthUser) {
    return this.booking.book(clientRequest(body, user.role), user.id);
  }
}
