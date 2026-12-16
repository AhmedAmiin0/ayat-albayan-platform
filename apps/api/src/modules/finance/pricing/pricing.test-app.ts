// HTTP test harness for /pricing (test-only): the pricing test root, fake auth, FX source and DB.
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { featureRoot } from '@/common/infra/test-root';
import { PricingModule } from './pricing.module';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import type { AuthUser } from '@/common/auth/verify-token';
import { fakeFx } from '@/modules/finance/fx/fx.fakes';
import { FX_FETCHER } from '@/modules/finance/fx/fx.fetcher';
import { FxRepo } from '@/modules/finance/fx/fx.repo';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { StorageService } from '@/common/storage/storage.service';
import { PdfRenderer } from '@/modules/reporting/report-pdf';
import { pdfFakes } from './list-pdf/tests/price-list-pdf.fakes';
import { PriceTables } from '@/modules/finance/price-lists';
import { fakePriceTables } from '@/modules/finance/price-lists/tests/price-tables.fakes';

const USERS: Record<string, AuthUser> = {
  admin: { id: 'admin-1', email: 'admin@x.com', role: 'admin' },
  teacher: { id: 'teacher-1', email: 't@x.com', role: 'teacher' },
};
const verify: TokenVerifier = async (token) => {
  const user = USERS[token];
  if (!user) throw new Error('bad token');
  return user;
};

export async function pricingApp() {
  const fx = fakeFx();
  const pdf = pdfFakes();
  const tables = fakePriceTables();
  const mod = await Test.createTestingModule({ imports: [featureRoot(PricingModule)] })
    .overrideProvider(PERMISSION_RESOLVER).useValue(systemResolver).overrideProvider(TOKEN_VERIFIER)
    .useValue(verify)
    .overrideProvider(FX_FETCHER)
    .useValue(fx.fetcher)
    .overrideProvider(FxRepo)
    .useValue(fx.queries)
    .overrideProvider(SettingsService).useValue(fakeSettings())
    .overrideProvider(PdfRenderer).useValue(pdf.renderer)
    .overrideProvider(StorageService).useValue(pdf.storage)
    .overrideProvider(PriceTables).useValue(tables)
    .compile();
  const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  const get = (url: string, token: 'admin' | 'teacher' = 'admin') =>
    app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${token}` } });
  const post = (url: string, body: object, token: 'admin' | 'teacher' = 'admin') =>
    app.inject({ method: 'POST', url, payload: body, headers: { authorization: `Bearer ${token}` } });
  return { app, fetcher: fx.fetcher, queries: fx.queries, get, post, pdf, tables };
}
