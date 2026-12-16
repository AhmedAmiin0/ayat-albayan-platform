import { metaAppSecretNameSchema, type MetaAppSecretName, type MetaAppView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const SAVED_FLAG = z
  .record(
    metaAppSecretNameSchema,
    z.enum(['has_app_secret', 'has_verify_token', 'has_access_token']),
  )
  .readonly()
  .decode({
    app_secret: 'has_app_secret',
    verify_token: 'has_verify_token',
    access_token: 'has_access_token',
  });

/** The view carries only whether each secret is saved, never its value. */
export const isSaved = (view: MetaAppView, name: MetaAppSecretName): boolean =>
  view[SAVED_FLAG[name]];

const SET = { tone: 'ok', glyph: 'fill', label: t.metaApps.secrets.set } as const;
const UNSET = { tone: 'neutral', glyph: 'hollow', label: t.metaApps.secrets.unset } as const;

export const secretChip = (saved: boolean) => (saved ? SET : UNSET);
