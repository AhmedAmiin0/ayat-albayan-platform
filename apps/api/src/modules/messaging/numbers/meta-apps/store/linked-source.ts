import type { LinkSource, LinkedApps, MetaAppSecrets } from './store.types';

const present = (secrets: MetaAppSecrets): Partial<Record<'access_token' | 'app_secret', string>> =>
  Object.fromEntries(
    (['access_token', 'app_secret'] as const).flatMap((k) => {
      const value = secrets[k];
      return value ? [[k, value]] : [];
    }),
  );

/**
 * A number linked to an enabled app reads the app id, app secret, token, verify token and Graph
 * version from it; a value saved on the number itself wins (a number in another business,
 * docs/71 part 1). An unlinked number, or one whose app is disabled, is returned as it is.
 */
export function withMetaApp(source: LinkSource, apps: LinkedApps): LinkSource {
  const app = apps.get(source.row.meta_app_id ?? '');
  if (!app) return source;
  const verify = app.secrets.verify_token;
  return {
    row: { ...source.row, app_id: source.row.app_id ?? app.app_id },
    secrets: { ...present(app.secrets), ...source.secrets },
    version: app.api_version,
    ...(verify ? { verifyToken: verify } : {}),
  };
}
