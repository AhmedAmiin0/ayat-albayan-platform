import { BadRequestException, HttpException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { badRequest, conflict } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import { z } from 'zod';
import { ValidationFailed } from '@/common/http/validation-failed';
import { errorMeta } from './activity.error';

describe('errorMeta (why a request was refused, never what it carried)', () => {
  it('a coded 400 keeps its code', () => {
    expect(errorMeta(badRequest('currency_mismatch', { currency: 'OMR' }))).toEqual({
      error_code: 'currency_mismatch',
    });
  });

  it('a coded 409 keeps its code', () => {
    expect(errorMeta(conflict('client_request_reused'))).toEqual({ error_code: 'client_request_reused' });
  });

  it('a zod 400 keeps the issue codes and paths, never the values or messages', () => {
    const schema = z.strictObject({ amount: z.number(), pricing: z.object({ n: z.int() }) });
    const body = { amount: 'secret-0551234567', pricing: { n: 1.5 }, extra: 1 };
    let thrown: unknown;
    try {
      parseOrThrow(schema, body);
    } catch (e) {
      thrown = e;
    }
    const meta = errorMeta(thrown);
    expect(meta.error_code).toBe('validation_failed');
    expect(meta.issues).toEqual(
      expect.arrayContaining([
        { path: 'amount', code: 'invalid_type' },
        { path: 'pricing.n', code: 'invalid_type' },
        { path: '', code: 'unrecognized_keys' },
      ]),
    );
    expect(JSON.stringify(meta)).not.toContain('0551234567');
    expect(JSON.stringify(meta)).not.toContain('extra');
  });

  it('a 500 (any non-HTTP error) is internal_error and never carries its message', () => {
    expect(errorMeta(new Error('connection to db at 10.0.0.1 failed'))).toEqual({ error_code: 'internal_error' });
    expect(errorMeta('boom')).toEqual({ error_code: 'internal_error' });
  });

  it('an uncoded HTTP error falls back to its snake_case message, else http_<status>', () => {
    expect(errorMeta(new NotFoundException())).toEqual({ error_code: 'http_404' });
    expect(errorMeta(new HttpException('stripe_not_configured', 503))).toEqual({ error_code: 'stripe_not_configured' });
    expect(errorMeta(new BadRequestException('Some free text, 0551234567'))).toEqual({ error_code: 'http_400' });
  });

  it('caps the issues at ten', () => {
    const refs = Array.from({ length: 30 }, (_, i) => ({ path: `f${i}`, code: 'invalid_type' }));
    const meta = errorMeta(new ValidationFailed({ message: 'validation_failed', issues: [] }, refs));
    expect(meta.issues).toHaveLength(10);
  });
});
