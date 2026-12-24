import { routeOwnerSchema } from '@ab/catalog';
import { courseObstacle, courseObstacleSchema } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';
import type { CourseBlockedProps } from './CourseBlocked.types';

const SALES = { ...t.booking.courseBlocked, length_unknown: t.booking.courseLengthUnknown };

/** Staff who book are told where to act instead. */
const TEXTS = z
  .record(routeOwnerSchema, z.record(courseObstacleSchema, z.string()))
  .readonly()
  .decode({ sales: SALES, admin: { ...SALES, ...t.booking.courseBlockedAdmin } });

export const blockedText = ({ view, mode }: CourseBlockedProps): string =>
  TEXTS[mode][courseObstacle(view) ?? 'subscription_required'];
