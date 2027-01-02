import { z } from 'zod';
import { linkRowSchema } from './link-audiences.schemas';

/**
 * Every link the platform sends and the app it opens (docs/72 Part 6): the only source of the
 * apps' intent filters, the assetlinks.json files and the link builders' tests. `/feedback/` waits
 * for a family app screen. `app.` /join/<token> stays shared: the family app opens that page in a
 * browser itself, so claiming it would loop. `family.` /join/ carries a lesson's id, or a student's
 * meeting invitation, and `api.` /join/ a teacher's lesson or meeting invitation (meeting-link.ts);
 * any other meeting link is /m/. The staff web's own pages, /classroom/ and the report page of a
 * plain-text reminder (/teacher/), stay shared: claiming one needs a store build. So do the api's
 * default short link base, payment pages and student room links.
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
    { audience: 'shared', host: 'app.ayatalbayan.com', prefix: '/m/', app: null, claimed: false },
    { audience: 'shared', host: 'app.ayatalbayan.com', prefix: '/s/', app: null, claimed: false },
    {
      audience: 'shared',
      host: 'app.ayatalbayan.com',
      prefix: '/classroom/',
      app: null,
      claimed: false,
    },
    {
      audience: 'shared',
      host: 'app.ayatalbayan.com',
      prefix: '/teacher/',
      app: null,
      claimed: false,
    },
    { audience: 'shared', host: 'api.ayatalbayan.com', prefix: '/r/', app: null, claimed: false },
    { audience: 'shared', host: 'api.ayatalbayan.com', prefix: '/pay/', app: null, claimed: false },
  ]);
