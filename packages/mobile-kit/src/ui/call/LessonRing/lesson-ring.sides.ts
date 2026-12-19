import {
  familyLessonCallQueryOptions,
  lessonCallCalls,
  lessonCallKeys,
  staffLessonCallQueryOptions,
} from '@ab/client-core';
import { call } from '../../../lib/http/api';
import type { RingSide } from './lesson-ring.schemas';
import type { RingWay } from './LessonRing.types';

const calls = lessonCallCalls(call);

export const RING_WAYS: Readonly<Record<RingSide, RingWay>> = {
  staff: {
    query: (ids) => staffLessonCallQueryOptions(call, ids),
    ring: (ids) => calls.staffRing(ids),
    direction: 'to_student',
    key: lessonCallKeys.staff.all,
  },
  family: {
    query: (ids) => familyLessonCallQueryOptions(call, ids),
    ring: (ids) => calls.familyRing(ids),
    direction: 'to_teacher',
    key: lessonCallKeys.family.all,
  },
};
