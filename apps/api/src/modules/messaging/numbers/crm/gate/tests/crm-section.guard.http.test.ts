import { Controller, Get, Global, Module } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { SettingsService } from '@/common/settings/settings.service';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { CrmGateModule, CrmSection } from '@/modules/messaging/numbers/crm/gate';

// A later phase's route behind @CrmSection: 404 while its switch is off, served once it is on.
@Controller()
class ProbeController {
  @Get('probe/contacts')
  @CrmSection('contacts')
  contacts(): { ok: true } {
    return { ok: true };
  }
}

@Controller()
@CrmSection('inbox')
class WholeController {
  @Get('probe/inbox')
  inbox(): { ok: true } {
    return { ok: true };
  }
}

const settings = fakeSettings();

@Global()
@Module({
  providers: [{ provide: SettingsService, useValue: settings }],
  exports: [SettingsService],
})
class FakeSettingsModule {}

@Module({
  imports: [FakeSettingsModule, CrmGateModule],
  controllers: [ProbeController, WholeController],
})
class ProbeModule {}

describe('@CrmSection guard', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [ProbeModule] }).compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  it('answers 404 crm_section_off while the section is off', async () => {
    const res = await app.inject({ method: 'GET', url: '/probe/contacts' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
  });

  it('serves the route once the section is on', async () => {
    vi.mocked(settings.all).mockResolvedValueOnce({
      ...(await settings.all()),
      crm_contacts_enabled: true,
    });
    const res = await app.inject({ method: 'GET', url: '/probe/contacts' });
    expect([res.statusCode, res.json()]).toEqual([200, { ok: true }]);
  });

  it('gates every route of a controller marked as a whole', async () => {
    const off = await app.inject({ method: 'GET', url: '/probe/inbox' });
    expect([off.statusCode, off.json().code]).toEqual([404, 'crm_section_off']);
    vi.mocked(settings.all).mockResolvedValueOnce({
      ...(await settings.all()),
      crm_inbox_enabled: true,
    });
    const on = await app.inject({ method: 'GET', url: '/probe/inbox' });
    expect(on.statusCode).toBe(200);
  });
});
