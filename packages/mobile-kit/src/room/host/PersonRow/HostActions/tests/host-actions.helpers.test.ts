import { actionOf } from '../host-actions.helpers';

test('the line takes the person’s name', () => {
  expect(actionOf('كتم صوت {name}', 'Suhaila')).toBe('كتم صوت Suhaila');
});

test('a line without a name slot is kept as it is', () => {
  expect(actionOf('إخراج', 'Suhaila')).toBe('إخراج');
});
