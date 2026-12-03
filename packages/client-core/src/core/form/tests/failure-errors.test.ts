import { describe, expect, it } from 'vitest';
import { ApiError } from '../../http';
import { failureErrors } from '../failure-errors';

const placed = (name: string) => ['full_name', 'items[0].name'].includes(name);
const formLine = (message: string) => ({ fields: {}, form: { '': [{ message }] } });

describe('failureErrors', () => {
  it('a 400 puts its issues under the fields; issues win over the code', () => {
    const body = {
      message: 'validation_failed',
      code: 'validation_failed',
      issues: [{ path: 'full_name', message: 'name_too_short', code: 'too_small', minimum: 2 }],
    };
    expect(failureErrors(new ApiError(400, body), placed)).toEqual({
      fields: {
        full_name: [
          { path: 'full_name', message: 'name_too_short', code: 'too_small', minimum: 2 },
        ],
      },
    });
  });

  it('an old 400 issue without a code reads as a custom one', () => {
    const body = { code: 'validation_failed', issues: [{ path: 'full_name', message: 'x' }] };
    expect(failureErrors(new ApiError(400, body), placed).fields.full_name).toEqual([
      { path: 'full_name', message: 'x', code: 'custom' },
    ]);
  });

  it('a numbered path becomes a field name', () => {
    const body = { code: 'validation_failed', issues: [{ path: 'items.0.name', message: 'x' }] };
    expect(failureErrors(new ApiError(400, body), placed).fields).toHaveProperty(['items[0].name']);
  });

  it('a root issue goes to the form line only', () => {
    const body = { code: 'validation_failed', issues: [{ path: '', message: 'empty_update' }] };
    expect(failureErrors(new ApiError(400, body), placed)).toEqual({
      fields: {},
      form: { '': [{ path: '', message: 'empty_update', code: 'custom' }] },
    });
  });

  it('a domain code goes to the form line', () => {
    expect(failureErrors(new ApiError(409, { code: 'phone_taken' }), placed)).toEqual(
      formLine('phone_taken'),
    );
  });

  it('a 200 the client could not read is bad_response', () => {
    const e = new ApiError(200, { code: 'bad_response', path: '/me/profile', issues: ['x'] });
    expect(failureErrors(e, placed)).toEqual(formLine('bad_response'));
  });

  it.each([
    ['a dropped connection', new TypeError('Failed to fetch')],
    ['a 503 with a code', new ApiError(503, { code: 'service_unavailable' })],
    ['a plain error', new Error('x')],
  ])('%s has no answer', (_, e) => {
    expect(failureErrors(e, placed)).toEqual(formLine('no_answer'));
  });

  it('a 4xx without a readable body is a plain error', () => {
    expect(failureErrors(new ApiError(404, 'Not Found'), placed)).toEqual(formLine('error'));
    expect(
      failureErrors(new ApiError(400, { code: 'validation_failed', issues: [] }), placed),
    ).toEqual(formLine('validation_failed'));
  });
});

describe('failureErrors with code fields', () => {
  const codeFields = { wrong_password: 'full_name', email_taken: 'email' };

  it('a domain code of a mounted field shows under it', () => {
    const e = new ApiError(400, { code: 'wrong_password' });
    expect(failureErrors(e, placed, codeFields)).toEqual({
      fields: { full_name: [{ path: 'full_name', message: 'wrong_password' }] },
    });
  });

  it('a domain code of a field that is not shown stays on the form line', () => {
    const e = new ApiError(409, { code: 'email_taken' });
    expect(failureErrors(e, placed, codeFields)).toEqual({
      fields: {},
      form: { email: [{ path: 'email', message: 'email_taken' }] },
    });
  });

  it('issues and no answer still win over a placed code', () => {
    expect(failureErrors(new TypeError('x'), placed, codeFields)).toEqual(formLine('no_answer'));
  });
});
