import { firstWebOrigin } from '@/modules/teaching/classroom/classroom.config';

/** WEB_ORIGIN as production sets it: a built link then matches the shared links table's rows. */
export const LINK_ORIGIN = firstWebOrigin(
  'https://app.ayatalbayan.com,https://family.ayatalbayan.com',
);
/** Every classroom link stays a browser link: Android never hands it to an app (docs/72 Part 6). */
export const SHARED_LINK = { audience: 'shared', app: null, claimed: false } as const;
