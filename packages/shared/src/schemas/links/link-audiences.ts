import { z } from 'zod';
import { linkRowSchema } from './link-audiences.schemas';

/**
 * Every link the platform sends and the app it opens (docs/72 Part 6): the only source of the
 * apps' intent filters, the assetlinks.json files and the link builders' tests. `/feedback/` waits
 * for a family app screen. `app.` /join/<token> stays shared: the family app opens that page in a
 * browser itself, so claiming it would loop.
 */
export const LINK_AUDIENCES = z
  .array(linkRowSchema)
  .readonly()
  .parse([
    {
      audience: 'customer',
      host: 'app.ayatalbayan.com',
      prefix: '/report/',
      app: 'family',
      claimed: true,
    },
    {
      audience: 'customer',
      host: 'app.ayatalbayan.com',
      prefix: '/feedback/',
      app: 'family',
      claimed: false,
    },
    {
      audience: 'customer',
      host: 'family.ayatalbayan.com',
      prefix: '/join/',
      app: 'family',
      claimed: true,
    },
    {
      audience: 'customer',
      host: 'family.ayatalbayan.com',
      prefix: '/lesson/',
      app: 'family',
      claimed: true,
    },
    {
      audience: 'staff',
      host: 'app.ayatalbayan.com',
      prefix: '/teacher-report/',
      app: 'staff',
      claimed: true,
    },
    {
      audience: 'staff',
      host: 'api.ayatalbayan.com',
      prefix: '/join/',
      app: 'staff',
      claimed: true,
    },
    { audience: 'shared', host: 'app.ayatalbayan.com', prefix: '/l/', app: null, claimed: false },
    { audience: 'shared', host: 'app.ayatalbayan.com', prefix: '/r/', app: null, claimed: false },
    {
      audience: 'shared',
      host: 'app.ayatalbayan.com',
      prefix: '/join/',
      app: null,
      claimed: false,
    },
    {
      audience: 'shared',
      host: 'api.ayatalbayan.com',
      prefix: '/meet/',
      app: null,
      claimed: false,
    },
  ]);
