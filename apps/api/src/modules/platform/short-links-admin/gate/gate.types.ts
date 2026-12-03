import type { RouteResult } from '@ab/core';
import type { shortLinkGateRoutes as routes } from '@ab/shared';
import type { RouteInputOf } from '@/common/http/route';

export type In<K extends keyof typeof routes> = RouteInputOf<(typeof routes)[K]>;
export type Out<K extends keyof typeof routes> = Promise<RouteResult<(typeof routes)[K]>>;
