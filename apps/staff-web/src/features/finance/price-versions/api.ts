import {
  priceVersionsCalls,
  priceVersionsQueryOptions,
  studentPricePlanQueryOptions,
} from '@ab/client-core';
import { call } from '@ab/web-kit';

// Price versions (docs/71 Part 4): read, publish once, and move a student between them.

export const priceVersionCalls = priceVersionsCalls(call);

export const versionsQuery = () => priceVersionsQueryOptions(call);

export const studentPlanQuery = (studentId: string) =>
  studentPricePlanQueryOptions(call, studentId);
