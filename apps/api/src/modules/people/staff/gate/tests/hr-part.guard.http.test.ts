import type { AcademySettings, HrPart as Part } from '@ab/settings';
import { Controller, Get, Global, Module, SetMetadata, UseGuards } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { fakeSettings } from '@/common/settings/settings.fakes';
import { SettingsService } from '@/common/settings/settings.service';
import { HrGateModule, HrPart } from '@/modules/people/staff/gate';
import { HrPartGuard } from '@/modules/people/staff/gate/hr-part.guard';

const UNKNOWN = 'payroll' as Part;

@Controller('probe')
class MarkedRoutes {
  @Get('file')
  @HrPart('staff_file')
  file(): { ok: true } {
    return { ok: true };
  }

  @Get('unmarked')
  @UseGuards(HrPartGuard)
  unmarked(): { ok: true } {
    return { ok: true };
  }

  @Get('misspelt')
  @SetMetadata('hr:part', UNKNOWN)
  @UseGuards(HrPartGuard)
  misspelt(): { ok: true } {
    return { ok: true };
  }
}

@Controller('probe')
@HrPart('pay_run')
class MarkedController {
  @Get('run')
  run(): { ok: true } {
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
  imports: [FakeSettingsModule, HrGateModule],
  controllers: [MarkedRoutes, MarkedController],
})
class ProbeModule {}

describe('@HrPart', () => {
  let app: NestFastifyApplication;
  beforeAll(async () => {
    const mod = await Test.createTestingModule({ imports: [ProbeModule] }).compile();
    app = mod.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });
  afterAll(() => app.close());

  const get = async (path: string, on: Partial<AcademySettings> = {}) => {
    vi.mocked(settings.all).mockResolvedValueOnce({ ...(await settings.all()), ...on });
    const res = await app.inject({ method: 'GET', url: `/probe/${path}` });
    return { status: res.statusCode, body: res.json() };
  };

  const FILE = { hr_enabled: true, hr_staff_file_enabled: true };

  it('answers 404 hr_part_off while the part is off, and serves it once it is live', async () => {
    expect(await get('file')).toMatchObject({ status: 404, body: { code: 'hr_part_off' } });
    expect(await get('file', FILE)).toEqual({ status: 200, body: { ok: true } });
  });

  it('gates every route of a controller marked as a whole', async () => {
    expect(await get('run', FILE)).toMatchObject({ status: 404, body: { code: 'hr_part_off' } });
    expect((await get('run', { ...FILE, hr_pay_run_enabled: true })).status).toBe(200);
  });

  it.each(['unmarked', 'misspelt'])('never opens a route whose mark is %s', async (path) => {
    expect((await get(path, FILE)).status).toBe(500);
  });
});
