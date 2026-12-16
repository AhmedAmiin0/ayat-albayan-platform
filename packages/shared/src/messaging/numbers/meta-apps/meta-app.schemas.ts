import { id } from '@ab/core';
import { z } from 'zod';
import { META_ID_RE, numberLabelSchema } from '../schemas';
import { META_APP_SECRET_NAMES } from './secret-names';

const metaId = z.string().trim().regex(META_ID_RE, 'invalid_id');

/** Graph versions look like v23.0 (wa_meta_apps checks the same). */
export const META_API_VERSION_RE = /^v\d{2}\.\d$/;
export const metaApiVersionSchema = z.string().trim().regex(META_API_VERSION_RE, 'invalid_version');

export const metaAppSecretNameSchema = z.enum(META_APP_SECRET_NAMES);
export type MetaAppSecretName = z.infer<typeof metaAppSecretNameSchema>;

const fields = {
  label: numberLabelSchema,
  business_id: metaId.nullable(),
  app_id: metaId,
  api_version: metaApiVersionSchema,
  enabled: z.boolean(),
};

/** POST /admin/meta-apps; a new app starts enabled unless asked. */
export const metaAppCreateSchema = z.object({
  ...fields,
  business_id: fields.business_id.optional(),
  enabled: fields.enabled.default(true),
});
export type MetaAppCreate = z.infer<typeof metaAppCreateSchema>;

/** PATCH /admin/meta-apps/:id: any non-empty subset. */
export const metaAppUpdateSchema = z
  .object(fields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'empty');
export type MetaAppUpdate = z.infer<typeof metaAppUpdateSchema>;

/** docs/71 part 1: a view never carries a secret value, only whether each one is saved. */
export const metaAppViewSchema = z.object({
  id: id(),
  label: z.string(),
  business_id: z.string().nullable(),
  app_id: z.string(),
  api_version: z.string(),
  enabled: z.boolean(),
  updated_at: z.string(),
  has_app_secret: z.boolean(),
  has_verify_token: z.boolean(),
  has_access_token: z.boolean(),
  /** Numbers that read their settings from this app. */
  linked_numbers: z.number().int().min(0),
});
export type MetaAppView = z.infer<typeof metaAppViewSchema>;

/** Graph debug_token of the app's own token; expires_at null = never expires (Graph sends 0). */
export const metaTokenInfoSchema = z.object({
  valid: z.boolean(),
  type: z.string().nullable(),
  expires_at: z.string().nullable(),
  scopes: z.array(z.string()),
});
export type MetaTokenInfo = z.infer<typeof metaTokenInfoSchema>;

export const metaAppNumberStatusSchema = z.object({
  id: id(),
  label: z.string(),
  enabled: z.boolean(),
  /** The phone answered with this number's effective token. */
  ok: z.boolean(),
  status: z.string().nullable(),
  quality_rating: z.string().nullable(),
});
export type MetaAppNumberStatus = z.infer<typeof metaAppNumberStatusSchema>;

/** POST /admin/meta-apps/:id/check. token null = no token saved or Graph did not answer. */
export const metaAppCheckSchema = z.object({
  server_now: z.string(),
  token: metaTokenInfoSchema.nullable(),
  numbers: z.array(metaAppNumberStatusSchema),
});
export type MetaAppCheck = z.infer<typeof metaAppCheckSchema>;

/** The 409 reasons of the meta-apps endpoints. */
export const META_APP_ERRORS = ['meta_app_in_use'] as const;
export const metaAppErrorSchema = z.enum(META_APP_ERRORS);
export type MetaAppError = z.infer<typeof metaAppErrorSchema>;
