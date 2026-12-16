import { defineRoute } from '@ab/core';
import {
  changePricePlanSchema,
  priceListVersionSchema,
  priceListVersionsSchema,
  publishPriceListSchema,
  studentParams,
  studentPricePlanSchema,
} from './price-lists.schemas';
import { publicPricingSchema } from './public-pricing.schemas';

const read = { permissions: ['pricing.read'], tags: ['pricing'] } as const;
const manage = { permissions: ['pricing.manage'], tags: ['pricing'] } as const;

/** Admin price versions (docs/71 Part 4), written once for the api and its clients. */
export const priceListRoutes = {
  versions: defineRoute({
    method: 'GET',
    path: '/price-lists',
    response: priceListVersionsSchema,
    ...read,
  }),
  publish: defineRoute({
    method: 'POST',
    path: '/price-lists',
    body: publishPriceListSchema,
    response: priceListVersionSchema,
    ...manage,
  }),
  studentPlan: defineRoute({
    method: 'GET',
    path: '/students/:studentId/price-plan',
    params: studentParams,
    response: studentPricePlanSchema,
    ...read,
  }),
  changePlan: defineRoute({
    method: 'PUT',
    path: '/students/:studentId/price-plan',
    params: studentParams,
    body: changePricePlanSchema,
    response: studentPricePlanSchema,
    ...manage,
  }),
};

/** The website's read of the current prices: no auth, throttled, cached by version. */
export const publicPricingRoutes = {
  current: defineRoute({
    method: 'GET',
    path: '/public/pricing',
    response: publicPricingSchema,
    tags: ['pricing'],
    isPublic: true,
  }),
};
