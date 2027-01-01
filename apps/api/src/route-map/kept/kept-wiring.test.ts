import { MODULE_METADATA } from '@nestjs/common/constants';
import { DiscoveryService, ModulesContainer } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppModule } from '@/app.module';
import { backgroundJobs, kickable } from '@/config/role/background-job';
import { compiledApp } from '@/route-map/route-map.test-util';
import { untakenOf } from './untaken.test-util';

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

/** The whole AppModule is compiled: seconds on a busy runner. */
const SLOW = { timeout: 60_000 };
const HOOKS = ['onModuleInit', 'onApplicationBootstrap'] as const;

// The built instance, not the provider's own metatype: that one is a bare function for a factory.
const instances = z.array(z.unknown()).transform((all) => all.filter((v) => v instanceof Object));

/** `Class hook`, for every hook of the instance. */
const hooksOf = (instance: object): string[] =>
  HOOKS.filter((hook) => hook in instance).map((hook) => `${instance.constructor.name} ${hook}`);

const listOf = (lines: string[]): string => `${lines.toSorted().join('\n')}\n`;

// After a change that is meant, from the repository's root (path first, or -u rewrites all lists):
// pnpm --filter api exec vitest run src/route-map/kept -u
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

  it('keeps every module, nested ones too', SLOW, async () => {
    const app = await compiledApp();
    const names = [...app.get(ModulesContainer).values()].map((m) => m.name);
    await app.close();
    await expect(listOf(names)).toMatchFileSnapshot('./__snapshots__/all-modules.txt');
  });

  // Listeners, jobs and warm-ups register themselves on start: no caller misses one that is gone.
  it('keeps every class that acts by itself when the API starts', SLOW, async () => {
    const app = await compiledApp();
    const built = instances.parse(
      app
        .get(DiscoveryService)
        .getProviders()
        .map((p) => p.instance),
    );
    await app.close();
    const lines = built.flatMap(hooksOf);
    await expect(listOf(lines)).toMatchFileSnapshot('./__snapshots__/start-hooks.txt');
  });

  // One of these may do its work in its constructor; without any other the app does not compile.
  it('keeps every provider that nothing needs', SLOW, async () => {
    const app = await compiledApp();
    const modules = [...app.get(ModulesContainer).values()];
    await app.close();
    await expect(listOf(untakenOf(modules))).toMatchFileSnapshot('./__snapshots__/untaken.txt');
  });
});
