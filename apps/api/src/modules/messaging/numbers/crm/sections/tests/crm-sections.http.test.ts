import type { CrmSectionsView } from '@ab/shared';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PERMISSION_RESOLVER, systemResolver, TOKEN_VERIFIER } from '@/common/auth/auth.guard';
import { messagingRoot } from '@/common/infra/test-root';
import { CrmSectionsModule } from '@/modules/messaging/numbers/crm/sections';
import { CrmSectionsService } from '@/modules/messaging/numbers/crm/sections/crm-sections.service';
import { verifyAs, type CrmApp } from './crm-sections.test-util';

// GET / PUT /admin/crm/sections through the real guards and route schemas; the service is spied on.
const VIEW: CrmSectionsView = { sections: [{ section: 'inbox', on: false, locked: false }] };

describe('/admin/crm/sections', () => {
  let t: CrmApp;
  let sections: CrmSectionsService;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [messagingRoot(CrmSectionsModule)] })
      .overrideProvider(PERMISSION_RESOLVER)
      .useValue(systemResolver)
      .overrideProvider(TOKEN_VERIFIER)
      .useValue(verifyAs)
      .compile();
    const app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    t = { app };
    sections = app.get(CrmSectionsService);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(sections, 'view').mockResolvedValue(VIEW);
    vi.spyOn(sections, 'save').mockResolvedValue(VIEW);
  });

  const call = (method: 'GET' | 'PUT', url: string, opts: { token?: string; body?: object } = {}) =>
    t.app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${opts.token ?? 'admin'}` },
      ...(opts.body ? { payload: opts.body } : {}),
    });

  it('the admin reads the view and flips one section', async () => {
    expect((await call('GET', '/admin/crm/sections')).json()).toEqual(VIEW);
    const res = await call('PUT', '/admin/crm/sections/contacts', { body: { on: true } });
    expect(res.statusCode).toBe(200);
    expect(sections.save).toHaveBeenCalledWith(
      { section: 'contacts', on: true },
      'a0000000-0000-4000-8000-000000000001',
    );
  });

  it('an unknown section or a bad body is 400; nothing saved', async () => {
    for (const [url, body] of [
      ['/admin/crm/sections/telegram', { on: true }],
      ['/admin/crm/sections/inbox', { on: 'yes' }],
    ] as const) {
      expect((await call('PUT', url, { body })).statusCode).toBe(400);
    }
    expect(sections.save).not.toHaveBeenCalled();
  });

  it('a teacher or a salesperson is 403 on both', async () => {
    for (const token of ['teacher', 'sales']) {
      expect((await call('GET', '/admin/crm/sections', { token })).statusCode).toBe(403);
      const put = await call('PUT', '/admin/crm/sections/inbox', { token, body: { on: true } });
      expect(put.statusCode).toBe(403);
    }
    expect(sections.save).not.toHaveBeenCalled();
  });
});
