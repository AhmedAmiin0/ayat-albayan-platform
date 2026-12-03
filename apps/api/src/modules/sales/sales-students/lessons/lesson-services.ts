import { Injectable } from '@nestjs/common';
import {
  LessonCancelService,
  LessonStatusService,
  OutcomeCorrection,
  RescheduleOneService,
} from '@/modules/teaching/lessons';

/** The admin's lesson services, held together (max-params: three constructor dependencies). */
@Injectable()
export class LessonServices {
  constructor(
    readonly one: RescheduleOneService,
    readonly cancels: LessonCancelService,
    readonly status: LessonStatusService,
    readonly corrections: OutcomeCorrection,
  ) {}
}
