import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { contractMap } from '@/route-map/contracts.test-util';
import type { RouteContract } from '@/route-map/route-map.types';
import { changedKeys, installedAnswersSchema } from './changed-keys.test-util';
import { closedShapes } from './closed-shapes.test-util';

const list = z.enum(['held', 'late']);
const answer = (schema: z.ZodType): unknown => z.toJSONSchema(schema, { io: 'input' });

describe('closedShapes', () => {
  it('names each strict object and each map with fixed keys, by its place', () => {
    const row = z.strictObject({ id: z.string(), by: z.strictObject({ name: z.string() }) });
    const schema = z.object({ items: z.array(row.nullable()), totals: z.record(list, z.int()) });
    expect(closedShapes(answer(schema))).toEqual({
      '.items[]': ['by', 'id'],
      '.items[].by': ['name'],
      '.totals': ['held', 'late'],
    });
  });

  it('names the strict objects of a tuple by their position', () => {
    const tiers = z.tuple([z.object({ id: z.string() }), z.strictObject({ base: z.number() })]);
    expect(closedShapes(answer(z.object({ tiers })))).toEqual({ '.tiers[1]': ['base'] });
  });

  it('numbers the shapes of a union and leaves open objects out', () => {
    const ring = z.strictObject({ kind: z.literal('ring') });
    const open = z.object({ kind: z.literal('open') });
    const band = z.strictObject({ kind: z.literal('band'), w: z.number() });
    expect(closedShapes(answer(z.discriminatedUnion('kind', [ring, open, band])))).toEqual({
      '#1': ['kind'],
      '#3': ['kind', 'w'],
    });
  });
});

// installed-answers.json holds the closed answer shapes of the apps already on phones and in open
// tabs. They refuse the whole answer over one key too many or too few, over a missing key that is
// not in `optional` and over a null in a key that is not in `nullable`. The file is never made
// again from newer code; a route leaves it only when no running app holds the strict copy any
// more. A new key goes out only on `with=` and stands in `asked`, once a test shows the plain call
// leaves it out.
//
// An installed copy also refuses what this check cannot see: a new value of a closed list, another
// type or a wider limit, a null inside a list, and a key that turns missing or null in an object
// that was open in that copy. Three such keys may be null on purpose:
// - `renewal.duration` of GET /sales/money/family, for a last package of a length that is not
//   sold; the database allows no such length today.
// - `role` of a presence answer and `kind` of a bell row, for a value the api itself does not know.
describe('the answers installed apps read strictly', () => {
  const file = readFileSync(join(__dirname, 'installed-answers.json'), 'utf8');
  const installed = installedAnswersSchema.parse(JSON.parse(file));
  let contracts: Record<string, RouteContract>;
  beforeAll(async () => {
    contracts = await contractMap();
  }, 60_000);

  it('no route sends a new key unasked, or drops, leaves out or nulls one the apps need', () => {
    expect(Object.keys(installed.answers)).toHaveLength(67);
    expect(changedKeys(installed, contracts)).toEqual([]);
  });

  it('no answer is strict any more, except the ones kept on purpose', () => {
    const strict = Object.entries(contracts).filter(([, { response }]) =>
      JSON.stringify(response ?? null).includes('"additionalProperties":false'),
    );
    expect(strict.map(([name]) => name).toSorted()).toEqual([
      'GET /crm/contact-views',
      'GET /settings',
      'PATCH /crm/contact-views/:id',
      'PATCH /settings',
      'POST /crm/contact-views',
      'PUT /messages/gate/auto',
      'PUT /messages/gate/cutover',
      'PUT /messages/gate/sending',
    ]);
  });

  it('are the only closed ones: a new route answers with open objects', () => {
    const closed = Object.entries(contracts).flatMap(([name, contract]) =>
      Object.keys(closedShapes(contract.response)).map((place) => `${name} ${place}`),
    );
    const known = Object.entries(installed.answers).flatMap(([name, places]) =>
      Object.keys(places).map((place) => `${name} ${place}`),
    );
    expect(closed.filter((place) => !known.includes(place))).toEqual([]);
  });
});
