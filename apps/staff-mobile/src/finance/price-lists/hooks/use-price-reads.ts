import { priceVersionsQueryOptions, studentPricePlanQueryOptions } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';

/** GET /price-lists, newest first: the first one is the current version. */
export const usePriceVersions = (enabled = true) =>
  useQuery({ ...priceVersionsQueryOptions(call), enabled });

/** GET /students/:id/price-plan; off for a viewer who cannot change it. */
export const useStudentPricePlan = (studentId: string, enabled: boolean) =>
  useQuery({ ...studentPricePlanQueryOptions(call, studentId), enabled });
