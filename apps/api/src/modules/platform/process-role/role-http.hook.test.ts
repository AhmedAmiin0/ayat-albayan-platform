import { Controller, Get } from '@nestjs/common';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { expect, it, onTestFinished } from 'vitest';
import type { AppRole } from '@/config/role/app-role';
import { registerRoleHttp } from './role-http';

@Controller()
class Pages {
  @Get(['health', 'students'])
  page() {
    return { ok: true };
  }
}

async function codes(role: AppRole): Promise<number[]> {
  const module = await Test.createTestingModule({ controllers: [Pages] }).compile();
  const app = module.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  onTestFinished(() => app.close());
  registerRoleHttp(app, role);
  await app.init();
  const urls = ['/health', '/students', '/%73tudents'];
  const answers = await Promise.all(urls.map((url) => app.inject({ url })));
  return answers.map((a) => a.statusCode);
}

it.each([
  ['taker', [200, 404, 404]],
  ['worker', [200, 404, 404]],
  ['api', [200, 200, 200]],
] as const)('%s: a closed path is «not found» before any handler runs', async (role, expected) => {
  expect(await codes(role)).toEqual(expected);
});
