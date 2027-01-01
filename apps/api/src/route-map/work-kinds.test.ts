import { readdirSync, readFileSync } from 'node:fs';
import { DiscoveryService } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { workKind } from '@/common/jobs/work';
import { workReach } from '@/common/jobs/work/work.schemas';
import { compiledApp } from './route-map.test-util';

const SRC = new URL('../', import.meta.url);

const taker = z.looseObject({
  spec: z.looseObject({
    kind: z.string(),
    reaches: z.unknown().optional(),
    payload: z.instanceof(z.ZodObject),
  }),
  take: z.unknown(),
  gaveUp: z.unknown(),
});

/**
 * Ids, numbers and closed lists: a row of work_items never holds a name or a text. Asked of what
 * the payload accepts, where a schema that drops an unknown field differs from a strict one, and of
 * what it gives out, for that is what the row holds.
 */
const plain = z.union([
  z.looseObject({ type: z.enum(['integer', 'number', 'boolean']) }),
  z.looseObject({ type: z.literal('string'), format: z.literal('uuid') }),
  z.looseObject({ enum: z.array(z.string()) }),
]);
const idsOnly = z.looseObject({
  additionalProperties: z.literal(false),
  properties: z.record(z.string(), plain),
});

async function specsOfTheApp() {
  const app = await compiledApp();
  const built = app
    .get(DiscoveryService)
    .getProviders()
    .map((p): unknown => p.instance);
  await app.close();
  return built.flatMap((instance) => taker.safeParse(instance).data?.spec ?? []);
}

const contracts = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.contract.test.ts'))
  .map((path) => readFileSync(new URL(path, SRC), 'utf8'))
  .join('\n');

describe('every kind of heavy work', () => {
  it('has one taker, says whom it reaches, and carries ids only', { timeout: 60_000 }, async () => {
    const specs = await specsOfTheApp();
    expect(specs.map((s) => s.kind).toSorted()).toEqual(workKind.options.toSorted());
    for (const { kind, reaches, payload } of specs) {
      expect(workReach.options, kind).toContain(reaches);
      for (const io of ['input', 'output'] as const)
        expect(idsOnly.safeParse(z.toJSONSchema(payload, { io })).error, kind).toBeUndefined();
    }
  });

  it.each(workKind.options)('%s holds the contract of every taker', (kind) => {
    expect(contracts).toContain(`takerContract('${kind}'`);
  });
});
