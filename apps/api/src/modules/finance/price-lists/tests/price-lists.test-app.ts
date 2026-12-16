// HTTP harness for the price-list routes (test-only): real controllers, PriceTables and
// PricePlans over a fake repo, fake auth, audit and rate limit.
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { AuditService } from '@/common/audit/audit.service';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { RateLimitRepo } from '@/common/http/rate-limit.repo';
import { ResponseCheckInterceptor } from '@/common/http/returns';
import { featureRoot } from '@/common/infra/test-root';
import { PriceListsModule } from '@/modules/finance/price-lists';
import { SalesOwnershipRule } from '@/modules/sales/sales';
import { PriceListsRepo } from '@/modules/finance/price-lists/price-lists.repo';
import type { PriceListRecord } from '@/modules/finance/price-lists/price-tables.types';
import { V1, V2 } from './price-tables.fakes';

export const ADMIN_ID = '00000000-0000-4000-8000-0000000000c1';
const USERS: Record<string, AuthUser> = {
  admin: { id: ADMIN_ID, email: null, role: 'admin' },
  sales: { id: '00000000-0000-4000-8000-0000000000c2', email: null, role: 'sales' },
  teacher: { id: '00000000-0000-4000-8000-0000000000c3', email: null, role: 'teacher' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

export function repoFake() {
  return {
    current: vi.fn(async (): Promise<PriceListRecord | null> => V2),
    byId: vi.fn(async (id: string) => [V1, V2].find((v) => v.id === id) ?? null),
    versions: vi.fn(async (): Promise<PriceListRecord[]> => [V2, V1]),
    publish: vi.fn(async (): Promise<PriceListRecord> => V2),
    studentPin: vi.fn(async (): Promise<{ id: string; price_list_id: string | null } | null> =>
      null),
    pinIfUnset: vi.fn(async () => undefined),
    setStudentPlan: vi.fn(async () => true),
  };
}

/** The part of a salesperson's ownership the plan check reads. */
interface Ownership {
  studentIds: string[];
  guardianIds: string[];
}

export type Token = 'admin' | 'sales' | 'teacher' | 'none';
interface Call {
  method: 'GET' | 'POST' | 'PUT';
  url: string;
  token?: Token;
  body?: object;
  headers?: Record<string, string>;
}

export async function priceListsApp() {
  const repo = repoFake();
  const audit = { record: vi.fn(async () => undefined) };
  const limits = { takeOrThrow: vi.fn(async (_take: object) => undefined) };
  const rule = { scope: vi.fn(async (_user: AuthUser): Promise<Ownership | null> => null) };
  const mod = await Test.createTestingModule({ imports: [featureRoot(PriceListsModule)] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver)
    .overrideProvider(TOKEN_VERIFIER).useValue(verify)
    .overrideProvider(PriceListsRepo).useValue(repo)
    .overrideProvider(AuditService).useValue(audit)
    .overrideProvider(RateLimitRepo).useValue(limits)
    .overrideProvider(SalesOwnershipRule).useValue(rule)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  app.useGlobalInterceptors(new ResponseCheckInterceptor(true));
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const call = ({ method, url, token = 'admin', body, headers = {} }: Call) => {
    const auth = token === 'none' ? {} : { authorization: `Bearer ${token}` };
    return app.inject({ method, url, payload: body, headers: { ...auth, ...headers } });
  };
  return { app, repo, audit, limits, rule, call };
}
