import { familyPushKeys } from './push.keys';

it('keeps the key the push registration already caches under', () => {
  expect(familyPushKeys.registration).toEqual(['push', 'family-registration']);
});
