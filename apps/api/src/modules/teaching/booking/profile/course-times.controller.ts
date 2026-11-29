import { courseTimesRoutes } from '@ab/shared';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { courseMoveRoutes } from './course-move.routes';

/** courses.reschedule (migration 990); the remaining lessons keep their count and teacher. */
@ApiBearerAuth()
@Controller()
export class CourseTimesController extends courseMoveRoutes(courseTimesRoutes) {}
