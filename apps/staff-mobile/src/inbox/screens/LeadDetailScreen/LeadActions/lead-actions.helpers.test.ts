import { booksTrial } from './lead-actions.helpers';

test('a converted or lost lead books no trial; any other status does', () => {
  expect(booksTrial('converted')).toBe(false);
  expect(booksTrial('lost')).toBe(false);
  expect(booksTrial('new')).toBe(true);
});
