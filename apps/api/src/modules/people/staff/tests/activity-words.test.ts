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
import { actionKey, entityOf } from '@/common/telemetry/activity/activity.route';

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

  it.each([
    ['HrConfigController', 'setPart'],
    ['HrConfigController', 'saveValues'],
    ['StandInController', 'keep'],
  ])('%s, %s: the line has words, and so has its group in the filter', (controller, handler) => {
    const [group = '', verb = ''] = actionKey(controller, handler).split('.');
    for (const { actions, groups } of LANGUAGES) {
      expect(actions).toHaveProperty([group, verb]);
      expect(groups).toHaveProperty(group);
    }
  });
});
