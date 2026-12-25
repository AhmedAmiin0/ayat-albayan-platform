import { z } from 'zod';

export const INTEGRATIONS_TABS = [
  'live',
  'notifications',
  'fx',
  'google',
  'answers',
  'media',
  'storage',
  'payment',
] as const;
export const integrationsTabSchema = z.enum(INTEGRATIONS_TABS);
export type IntegrationsTab = z.infer<typeof integrationsTabSchema>;

/** `?tab=`; live lessons is the default and has no `?tab=`, anything else is dropped. */
export const integrationsTabSearch = z.object({
  tab: integrationsTabSchema.optional().catch(undefined),
});
export type IntegrationsTabSearch = z.infer<typeof integrationsTabSearch>;
