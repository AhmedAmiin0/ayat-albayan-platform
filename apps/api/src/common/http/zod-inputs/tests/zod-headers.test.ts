import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ValidationFailed } from '@/common/http/validation-failed';
import { headersOf } from '@/common/http/zod-inputs/zod-headers';

const ctxOf = (headers: object): ExecutionContext =>
  ({ switchToHttp: () => ({ getRequest: () => ({ headers }) }) }) as unknown as ExecutionContext;
const schema = z.object({ 'if-none-match': z.string().optional() });

describe('headersOf (@ZodHeaders): the request headers parsed by a zod schema', () => {
  it('answers the parsed headers; unknown ones are dropped', () => {
    const ctx = ctxOf({ 'if-none-match': '"2"', host: 'x' });
    expect(headersOf(schema, ctx)).toEqual({ 'if-none-match': '"2"' });
  });

  it('a missing optional header is undefined', () => {
    expect(headersOf(schema, ctxOf({}))).toEqual({});
  });

  it('a header that breaks the schema is the 400 validation envelope', () => {
    const strict = z.object({ 'x-n': z.literal('1') });
    expect(() => headersOf(strict, ctxOf({ 'x-n': '2' }))).toThrow(ValidationFailed);
  });
});
