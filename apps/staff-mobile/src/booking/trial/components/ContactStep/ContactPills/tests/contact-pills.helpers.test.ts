import { pillHandlers } from '@/booking/trial/components/ContactStep/ContactPills/contact-pills.helpers';

test('pillHandlers: a picked pill stores its value, the empty pill stores null', () => {
  const onChange = jest.fn();
  const { onGender, onSource } = pillHandlers(onChange);
  onGender('female');
  onGender('');
  onSource('');
  expect(onChange.mock.calls).toEqual([
    [{ studentGender: 'female' }],
    [{ studentGender: null }],
    [{ source: null }],
  ]);
});
