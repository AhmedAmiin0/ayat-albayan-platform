import { defineRoute, id } from '@ab/core';
import { z } from 'zod';
import { numberSecretSchema } from '../schemas';
import {
  metaAppCheckSchema,
  metaAppCreateSchema,
  metaAppSecretNameSchema,
  metaAppUpdateSchema,
  metaAppViewSchema,
} from './meta-app.schemas';

const READ = { permissions: ['settings.read'], tags: ['numbers'] } as const;
const MANAGE = { permissions: ['numbers.manage'], tags: ['numbers'] } as const;
const byId = z.object({ id: id() });
const secretParams = z.object({ id: id(), name: metaAppSecretNameSchema });

/** Reusable Meta app settings for numbers (docs/71 part 1); secrets are write-only. */
export const metaAppsRoutes = {
  list: defineRoute({
    method: 'GET',
    path: '/admin/meta-apps',
    response: z.array(metaAppViewSchema),
    ...READ,
  }),
  create: defineRoute({
    method: 'POST',
    path: '/admin/meta-apps',
    body: metaAppCreateSchema,
    response: metaAppViewSchema,
    ...MANAGE,
  }),
  update: defineRoute({
    method: 'PATCH',
    path: '/admin/meta-apps/:id',
    params: byId,
    body: metaAppUpdateSchema,
    response: metaAppViewSchema,
    ...MANAGE,
  }),
  /** 409 meta_app_in_use while a number is linked. */
  remove: defineRoute({
    method: 'DELETE',
    path: '/admin/meta-apps/:id',
    params: byId,
    response: 'empty',
    ...MANAGE,
  }),
  setSecret: defineRoute({
    method: 'PUT',
    path: '/admin/meta-apps/:id/secrets/:name',
    params: secretParams,
    body: numberSecretSchema,
    response: metaAppViewSchema,
    ...MANAGE,
  }),
  clearSecret: defineRoute({
    method: 'DELETE',
    path: '/admin/meta-apps/:id/secrets/:name',
    params: secretParams,
    response: metaAppViewSchema,
    ...MANAGE,
  }),
  check: defineRoute({
    method: 'POST',
    path: '/admin/meta-apps/:id/check',
    params: byId,
    response: metaAppCheckSchema,
    ...MANAGE,
  }),
};
