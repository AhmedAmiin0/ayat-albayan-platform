import { Injectable } from '@nestjs/common';
import { ConflictChecker } from '@/modules/teaching/scheduling';
import { CourseChangePlanner } from './course-change.planner';
import { CourseChangeWriter } from './course-change-writer.repo';

/**
 * The shared services CourseChange talks to (one injectable, so constructors stay at ≤ 3 params).
 */
@Injectable()
export class CourseChangeDeps {
  constructor(
    readonly checker: ConflictChecker,
    readonly planner: CourseChangePlanner,
    readonly writer: CourseChangeWriter,
  ) {}
}
