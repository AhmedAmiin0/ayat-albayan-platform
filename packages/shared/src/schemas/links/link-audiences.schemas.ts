import { z } from 'zod';

export const linkAudiences = ['customer', 'staff', 'shared'] as const;
export const linkAudience = z.enum(linkAudiences);
export type LinkAudience = z.infer<typeof linkAudience>;

export const linkApps = ['family', 'staff'] as const;
export const linkApp = z.enum(linkApps);
export type LinkApp = z.infer<typeof linkApp>;

export const linkHosts = [
  'app.ayatalbayan.com',
  'family.ayatalbayan.com',
  'api.ayatalbayan.com',
] as const;
export const linkHost = z.enum(linkHosts);
export type LinkHost = z.infer<typeof linkHost>;

/**
 * One link the platform sends. `app` is the app its audience belongs to (null for shared links);
 * `claimed` is false when that app has no screen for it yet, so Android keeps opening the browser.
 */
export const linkRowSchema = z
  .object({
    audience: linkAudience,
    host: linkHost,
    prefix: z.string().regex(/^\/[a-z-]+\/$/),
    app: linkApp.nullable(),
    claimed: z.boolean(),
  })
  .refine((row) => !row.claimed || row.app !== null, { message: 'a claimed link needs an app' });
export type LinkRow = z.infer<typeof linkRowSchema>;

export const certFingerprint = z.string().regex(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);

export const assetStatementSchema = z.object({
  relation: z.tuple([z.literal('delegate_permission/common.handle_all_urls')]),
  target: z.object({
    namespace: z.literal('android_app'),
    package_name: z.string().min(1),
    sha256_cert_fingerprints: z.array(certFingerprint).min(1),
  }),
});
export type AssetStatement = z.infer<typeof assetStatementSchema>;

export const intentFilterSchema = z.object({
  action: z.literal('VIEW'),
  autoVerify: z.literal(true),
  data: z.array(z.object({ scheme: z.literal('https'), host: linkHost, pathPrefix: z.string() })),
  category: z.tuple([z.literal('BROWSABLE'), z.literal('DEFAULT')]),
});
export type IntentFilter = z.infer<typeof intentFilterSchema>;
