import { cancelRequest } from './cancel-lesson.helpers';

test('a canceller and a reason make the request, with the reason trimmed', () => {
  expect(cancelRequest({ scope: 'rule', by: 'teacher', reason: '  سفر  ' })).toEqual({
    scope: 'rule',
    by: 'teacher',
    reason: 'سفر',
  });
});

test('no canceller or a blank reason: no request', () => {
  expect(cancelRequest({ scope: 'one', by: '', reason: 'سفر' })).toBeNull();
  expect(cancelRequest({ scope: 'one', by: 'teacher', reason: '   ' })).toBeNull();
});
