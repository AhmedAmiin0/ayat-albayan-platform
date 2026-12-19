import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { PreviewReadOnlyGuard } from '@/modules/messaging/numbers/crm/inbox/access';

const ctxOf = (method: string, query: unknown) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ method, query }) }),
  }) as unknown as ExecutionContext;

describe('PreviewReadOnlyGuard: «معاينة كـ» writes nothing', () => {
  it('refuses a write carrying ?as=', () => {
    expect(() => new PreviewReadOnlyGuard().canActivate(ctxOf('POST', { as: 'sales' }))).toThrow();
    expect(() => new PreviewReadOnlyGuard().canActivate(ctxOf('PUT', { as: '' }))).toThrow();
  });

  it('lets reads and plain writes through', () => {
    expect(new PreviewReadOnlyGuard().canActivate(ctxOf('GET', { as: 'sales' }))).toBe(true);
    expect(new PreviewReadOnlyGuard().canActivate(ctxOf('POST', {}))).toBe(true);
    expect(new PreviewReadOnlyGuard().canActivate(ctxOf('POST', undefined))).toBe(true);
  });
});
