import { lessonCallPushDataSchema } from '@ab/schedule';
import { aCallPush, RING_ID } from '../../../../testing/lesson-call.builder';
import { showParamsOf } from '../show-params';

const ring = lessonCallPushDataSchema.parse(aCallPush({ direction: 'to_teacher' }));
const viewer = { scheme: 'light', locale: 'en', timeZone: 'Asia/Riyadh' } as const;

test('the screen’s launch props are strings, with the viewer’s look, language and zone', () => {
  const params = showParamsOf(ring, { url: 'x://room', apiUrl: 'http://api', viewer });
  expect(params.props).toEqual({
    callerName: 'أ. مريم',
    direction: 'to_teacher',
    startsAt: '2026-12-18T10:00:00.000Z',
    lessonLabel: 'حفظ',
    ringSeconds: '30',
    scheme: 'light',
    locale: 'en',
    timeZone: 'Asia/Riyadh',
  });
});

test('the heads-up names the caller and the direction; the routes follow the api url', () => {
  const params = showParamsOf(ring, { url: 'x://room', apiUrl: 'http://api//', viewer });
  expect(params.title).toContain('أ. مريم');
  expect(params.body).toBe('يرنّ عليك: ينتظرك في الحلقة');
  expect(params.channelName).toBe('مكالمات الحلقة');
  expect(params.declineUrl).toBe(`http://api/public/lesson-rings/${RING_ID}/decline`);
});
