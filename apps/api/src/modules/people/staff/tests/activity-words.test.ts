import {
  hrConfigRoutes,
  myPaperRoutes,
  staffPaperKindRoutes,
  staffPaperRoutes,
  standInRoutes,
} from '@ab/shared';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { describe, expect, it } from 'vitest';
import { entityOf } from '@/common/telemetry/activity/activity.route';

const ROUTES = [
  ...Object.values(hrConfigRoutes),
  ...Object.values(myPaperRoutes),
  ...Object.values(staffPaperKindRoutes),
  ...Object.values(staffPaperRoutes),
  ...Object.values(standInRoutes),
];
const LANGUAGES = [ar.activity, en.activity];
/** The log shows the item of a line in a column of its own, beside the words of the action. */
const WRITES = ROUTES.filter(({ method }) => method !== 'GET').map(({ method, path }) => ({
  line: `${method} ${path}`,
  item: entityOf(path, {}).entity ?? '',
}));

describe('the lines HR writes in the activity log', () => {
  it.each(WRITES)('$line: its item «$item» has words in both languages', ({ item }) => {
    for (const { entities } of LANGUAGES) expect(Object.keys(entities)).toContain(item);
  });

  // These three have no words of their own: their line is the verb, then the item.
  it.each(['setPart', 'saveValues', 'keep'])('the verb %s has words in both languages', (verb) => {
    for (const { verbs } of LANGUAGES) expect(Object.keys(verbs)).toContain(verb);
  });
});
