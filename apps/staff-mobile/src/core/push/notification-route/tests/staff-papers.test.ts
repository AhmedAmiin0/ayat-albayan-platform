import { staffPapersNoticeData } from '@ab/shared';
import { routeIn } from '@/core/push/notification-route';

// The notice goes out under a kind every installed build knows; `open` says where it belongs.
const PAPERS = { kind: 'meeting_invite', ...staffPapersNoticeData() };

test.each([
  ['admin', '/more/account/papers', '/(tabs)/more/account/papers'],
  ['teacher', '/teacher/more/account/papers', '/teacher/more/account/papers'],
  ['sales', '/sales/more/account/papers', '/sales/more/account/papers'],
  ['assistant', '/assistant/more/account/papers', '/assistant/more/account/papers'],
] as const)('in the %s tree it opens the own papers, a screen that exists', (tree, href, file) => {
  expect(routeIn(tree, PAPERS, () => false)).toBe(href);
  expect(jest.requireActual(`../../../../../app${file}`)).toHaveProperty('default');
});

test('without `open` the kind keeps its own screen', () => {
  expect(routeIn('admin', { kind: 'meeting_invite' })).toBe('/more/live/meetings');
  expect(routeIn('teacher', { kind: 'meeting_invite' })).toBe('/teacher/more/meetings');
});

test('something that is not our push opens nothing, whatever it names', () => {
  expect(routeIn('admin', { ...PAPERS, kind: 'promo' })).toBeNull();
  expect(routeIn('sales', staffPapersNoticeData())).toBeNull();
});
