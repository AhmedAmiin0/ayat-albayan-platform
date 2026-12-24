import { MODULE_METADATA } from '@nestjs/common/constants';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AppModule } from '@/app.module';
import { backgroundJobs, kickable } from '@/config/role/background-job';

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
    await expect(`${lines.toSorted().join('\n')}\n`).toMatchFileSnapshot(
      './__snapshots__/jobs.txt',
    );
  });
});
