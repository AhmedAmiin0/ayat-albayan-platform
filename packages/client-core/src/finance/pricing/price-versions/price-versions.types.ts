import type {
  ChangePricePlan,
  PriceListVersion,
  PriceListVersions,
  PublishPriceListInput,
  StudentPricePlan,
} from '@ab/shared';
import type { RouteQueryContext } from '../../../core/query';

interface Read<T> {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<T>;
  staleTime: number;
}

export type PriceVersionsQuery = Read<PriceListVersions>;
export type StudentPricePlanQuery = Read<StudentPricePlan>;

export interface ChangePlanInput extends ChangePricePlan {
  studentId: string;
}

export interface PriceVersionsCalls {
  publish: (body: PublishPriceListInput) => Promise<PriceListVersion>;
  changePlan: (input: ChangePlanInput) => Promise<StudentPricePlan>;
}
