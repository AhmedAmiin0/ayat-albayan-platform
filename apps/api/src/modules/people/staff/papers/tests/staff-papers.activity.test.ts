import { myPaperRoutes, staffPaperKindRoutes, staffPaperRoutes } from '@ab/shared';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { describe, expect, it } from 'vitest';

// The activity page names a line by the controller and handler that wrote it.
const WRITTEN = [
  { group: 'staffPapers', routes: staffPaperRoutes },
  { group: 'myPapers', routes: myPaperRoutes },
  { group: 'paperKinds', routes: staffPaperKindRoutes },
] as const;
/** The one handler that is not called like its route. */
const handlerOf = (route: string): string => (route === 'patch' ? 'update' : route);

describe('the activity lines of the papers', () => {
  it.each(WRITTEN)('$group has words for every write, in both languages', ({ group, routes }) => {
    const handlers = Object.entries(routes)
      .filter(([, route]) => route.method !== 'GET')
      .map(([name]) => handlerOf(name));
    for (const { activity } of [ar, en])
      expect(Object.keys(activity.actions[group]).toSorted()).toEqual(handlers.toSorted());
  });
});
