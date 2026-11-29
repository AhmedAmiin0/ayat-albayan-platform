import { Controller, Post, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { firstValueFrom, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { badRequest, conflict } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import { ActivityInterceptor } from './activity.interceptor';
import type { ActivityWriter } from './activity.writer';

@Controller('sales/payment-links')
class LinksController {
  @Post()
  create(): string {
    return 'created';
  }
}

const ctx = {
  getType: () => 'http',
  getClass: () => LinksController,
  getHandler: () => LinksController.prototype.create,
  switchToHttp: () => ({
    getRequest: () => ({ method: 'POST', headers: {}, body: { studentId: 'x', amount: 9 } }),
  }),
} as unknown as ExecutionContext;

async function answered(error: unknown) {
  const writer = { push: vi.fn() };
  const interceptor = new ActivityInterceptor(new Reflector(), writer as unknown as ActivityWriter);
  const failing = { handle: () => throwError(() => error) };
  await firstValueFrom(interceptor.intercept(ctx, failing)).catch(() => undefined);
  return writer.push.mock.calls[0]?.[0] as { status: number; meta: Record<string, unknown> };
}

describe('ActivityInterceptor on a refused request', () => {
  it('a coded 400 logs its code', async () => {
    const row = await answered(badRequest('currency_mismatch'));
    expect(row).toMatchObject({ status: 400, meta: { fields: ['studentId', 'amount'], error_code: 'currency_mismatch' } });
  });

  it('a coded 409 logs its code', async () => {
    expect(await answered(conflict('client_request_reused'))).toMatchObject({
      status: 409,
      meta: { error_code: 'client_request_reused' },
    });
  });

  it('a zod 400 logs the issue codes and paths only', async () => {
    let thrown: unknown;
    try {
      parseOrThrow(z.strictObject({ amount: z.number() }), { amount: 'forty' });
    } catch (e) {
      thrown = e;
    }
    const row = await answered(thrown);
    expect(row.meta).toMatchObject({
      error_code: 'validation_failed',
      issues: [{ path: 'amount', code: 'invalid_type' }],
    });
    expect(JSON.stringify(row)).not.toContain('forty');
  });

  it('a 500 logs internal_error without the error text', async () => {
    const row = await answered(new Error('db password=hunter2'));
    expect(row.status).toBe(500);
    expect(row.meta).toMatchObject({ error_code: 'internal_error' });
    expect(JSON.stringify(row)).not.toContain('hunter2');
  });
});
