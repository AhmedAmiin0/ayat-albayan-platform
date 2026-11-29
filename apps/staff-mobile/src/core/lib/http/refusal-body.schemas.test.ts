import { refusalBodySchema } from './refusal-body.schemas';

test('reads the code and the issue messages', () => {
  const body = { code: 'nope', issues: [{ path: 'x', message: 'bad' }] };
  expect(refusalBodySchema.parse(body)).toEqual({ code: 'nope', issues: [{ message: 'bad' }] });
});

test('a field of the wrong shape reads as absent, a bad issue as null', () => {
  expect(refusalBodySchema.parse({ code: 7, issues: 'x' })).toEqual({ issues: [] });
  expect(refusalBodySchema.parse({ issues: [3, { message: 1 }] }).issues).toEqual([null, null]);
});

test('a body that is not an object fails', () => {
  expect(refusalBodySchema.safeParse(null).success).toBe(false);
});
