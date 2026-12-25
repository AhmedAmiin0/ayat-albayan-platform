import { type TouchedLessons as Touched, touchedLessonsRoute as route } from '@ab/shared';
import { Controller, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { HrPart } from '@/modules/platform/hr-gate';
import { OwnTeacherGuard } from '@/modules/people/teachers';
import { TouchedLessons } from './touched';

/**
 * What days off would touch: the office for anyone, a teacher for their own. The decorator nearest
 * the class asks first, so a part that is off is a 404 for a colleague too, not a 403.
 */
@ApiBearerAuth()
@UseGuards(OwnTeacherGuard)
@HrPart('leave_lessons')
@Controller()
export class TouchedLessonsController {
  constructor(private readonly lessons: TouchedLessons) {}

  @Route(route)
  touched(@RouteInput() { params, query }: RouteInputOf<typeof route>): Promise<Touched> {
    return this.lessons.of(params.id, query);
  }
}
