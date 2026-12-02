import type { RouteResult } from '@ab/core';
import type { courseCardRoutes } from '@ab/shared';
import type { RouteOwner as CardTree } from '@ab/catalog';

type Answer<K extends keyof typeof courseCardRoutes> = Promise<
  RouteResult<(typeof courseCardRoutes)[K]>
>;

export interface StudentPackage {
  studentId: string;
  subscriptionId: string;
}

export interface CourseCardCalls {
  card: (input: { studentId: string; tree: CardTree }) => Answer<'card'>;
  extendPreview: (input: StudentPackage) => Answer<'extendPreview'>;
  extend: (input: StudentPackage) => Answer<'extend'>;
}
