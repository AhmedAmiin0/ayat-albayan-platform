// HTTP harness of the renewal preview (test-only): its real controller, guards and services over
// fakes of the facts, templates, quotes and texts. The test file mocks the pure `plan` functions.
import type { SubscriptionView } from '@ab/money';
import { Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import {
  PERMISSION_RESOLVER,
  systemResolver,
  TOKEN_VERIFIER,
  type TokenVerifier,
} from '@/common/auth/auth.guard';
import { DB } from '@/common/db/db.module';
import { featureRoot } from '@/common/infra/test-root';
import { RenewalsController } from '@/modules/finance/stripe/renewals/renewals.controller';
import {
  RenewalQuotes,
  RenewalTemplates,
  RenewalTexts,
} from '@/modules/finance/stripe/renewals/send';
import { RenewalFactsService } from '@/modules/finance/stripe/renewals/store';
import { FinishedPackagesRepo, PREVIEW_PROVIDERS } from '.';
import { factsOf, previewServices } from './preview.fakes';
import type { FinishedPackage } from './preview.types';

const ROLES = ['admin', 'sales', 'teacher', 'guardian'] as const;
type Asker = (typeof ROLES)[number];
const verify: TokenVerifier = async (token) => {
  const role = ROLES.find((r) => r === token);
  if (!role) throw new Error('bad token');
  return { id: `${role}-1`, email: null, role };
};

const m = previewServices();
interface Asked {
  since: string;
  most: number;
}
const finished = { lately: vi.fn(async (_asked: Asked): Promise<FinishedPackage[]> => []) };
const table = { insert: vi.fn(), update: vi.fn(), upsert: vi.fn(), delete: vi.fn() };
const db = { from: vi.fn(() => table), rpc: vi.fn() };

@Module({
  controllers: [RenewalsController],
  providers: [
    ...PREVIEW_PROVIDERS,
    { provide: RenewalFactsService, useValue: m.facts },
    { provide: RenewalTemplates, useValue: m.templates },
    { provide: RenewalQuotes, useValue: m.quotes },
    { provide: RenewalTexts, useValue: m.texts },
  ],
})
class PreviewTestModule {}

/** These packages finished lately, the newest first, and their facts can be read. */
function packages(...sold: SubscriptionView[]): void {
  finished.lately.mockResolvedValue(
    sold.map((p) => ({ subscription_id: p.id, ended_at: p.balance.ended_at ?? '' })),
  );
  m.facts.of.mockResolvedValue(new Map(sold.map((p) => [p.id, factsOf(p)])));
}

export async function previewApp() {
  const mod = await Test.createTestingModule({ imports: [featureRoot(PreviewTestModule)] })
    .overrideProvider(DB)
    .useValue(db)
    .overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(PERMISSION_RESOLVER)
    .useValue(systemResolver)
    .overrideProvider(FinishedPackagesRepo)
    .useValue(finished)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const get = (asker: Asker = 'admin') =>
    app.inject({
      method: 'GET',
      url: '/admin/package-renewals/preview',
      headers: { authorization: `Bearer ${asker}` },
    });
  const writes = [...Object.values(table), db.rpc];
  return { ...m, app, finished, packages, get, writes };
}
