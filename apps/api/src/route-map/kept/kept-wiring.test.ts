import { MODULE_METADATA } from '@nestjs/common/constants';
import { DiscoveryService, ModulesContainer } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppModule } from '@/app.module';
import { backgroundJobs, kickable } from '@/config/role/background-job';
import { compiledApp } from '@/route-map/route-map.test-util';

const classSchema = z.custom<{ name: string }>((v) => typeof v === 'function');
const importSchema = z.union([
  classSchema,
  z.object({ module: classSchema }).transform((d) => d.module),
]);

const moduleNames = (): string[] =>
  z
    .array(importSchema)
    .parse(Reflect.getMetadata(MODULE_METADATA.IMPORTS, AppModule))
    .map((m) => m.name);

const HOOKS = ['onModuleInit', 'onApplicationBootstrap'] as const;

/** `Class hook`, for every hook of the class. */
const hooksOf = ({ name, prototype }: { name: string; prototype: object }): string[] =>
  HOOKS.filter((hook) => hook in prototype).map((hook) => `${name} ${hook}`);

const hookedClass = z.custom<{ name: string; prototype: object }>(
  (v) => typeof v === 'function' && v.prototype !== undefined,
);

const listOf = (lines: string[]): string => `${lines.toSorted().join('\n')}\n`;

// A folder move or a generated list wires the same program: same modules in the same order (the
// order decides the boot hooks), same jobs under the same names (the worker's kick route).
describe('the wiring of the API (R-GND-01)', () => {
  it('keeps the modules of AppModule in order', async () => {
    await expect(`${moduleNames().join('\n')}\n`).toMatchFileSnapshot(
      './__snapshots__/modules.txt',
    );
  });

  it('keeps every background job, its class and its kick method', async () => {
    const lines = [...backgroundJobs()].map(
      ([name, job]) => `${name} ${job.name} kick=${kickable(name)?.method ?? '-'}`,
    );
    await expect(listOf(lines)).toMatchFileSnapshot('./__snapshots__/jobs.txt');
  });

  it('keeps every module, nested ones too', async () => {
    const app = await compiledApp();
    const names = [...app.get(ModulesContainer).values()].map((m) => m.name);
    await app.close();
    await expect(listOf(names)).toMatchFileSnapshot('./__snapshots__/all-modules.txt');
  });

  // Listeners, jobs and warm-ups register themselves on start: no caller misses one that is gone.
  it('keeps every class that acts by itself when the API starts', async () => {
    const app = await compiledApp();
    const classes = app
      .get(DiscoveryService)
      .getProviders()
      .map((p) => p.metatype);
    await app.close();
    const lines = classes.flatMap((c) => {
      const found = hookedClass.safeParse(c);
      return found.success ? hooksOf(found.data) : [];
    });
    await expect(listOf(lines)).toMatchFileSnapshot('./__snapshots__/start-hooks.txt');
  });
});
