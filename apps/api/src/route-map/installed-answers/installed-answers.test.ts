import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { contractMap } from '@/route-map/contracts.test-util';
import type { RouteContract } from '@/route-map/route-map.types';
import { changedKeys, closedShapes, installedAnswersSchema } from './closed-shapes.test-util';

const list = z.enum(['held', 'late']);
const answer = (schema: z.ZodType): unknown => z.toJSONSchema(schema, { io: 'input' });
const route = (response: z.ZodType, query?: z.ZodType): Record<string, RouteContract> => ({
  'GET /x': { response: answer(response), ...(query ? { query: answer(query) } : {}) },
});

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

describe('changedKeys', () => {
  const installed = { answers: { 'GET /x': { '.items[]': ['id'] } }, asked: {} };
  const rows = (shape: z.ZodRawShape) => z.object({ items: z.array(z.object(shape)) });
  const grown = rows({ id: z.string(), phone: z.string().optional() });

  it('names a new key with its route and place', () => {
    expect(changedKeys(installed, route(grown))).toEqual(['GET /x .items[].phone']);
  });

  it('names a new key of a map with fixed keys', () => {
    const totals = { answers: { 'GET /x': { '.totals': ['held'] } }, asked: {} };
    const map = z.object({ totals: z.record(list, z.int()) });
    expect(changedKeys(totals, route(map))).toEqual(['GET /x .totals.late']);
  });

  it('names a key that is gone, with its place or its whole route too', () => {
    const gone = ['GET /x .items[].id is gone'];
    expect(changedKeys(installed, route(rows({})))).toEqual(gone);
    expect(changedKeys(installed, route(z.object({ extra: z.string() })))).toEqual(gone);
    expect(changedKeys(installed, {})).toEqual(gone);
  });

  it('lets a key behind `with=` pass only when it is listed as asked', () => {
    const query = z.object({ with: z.array(z.enum(['phone'])).optional() });
    const listed = { ...installed, asked: { 'GET /x': { '.items[]': ['phone'] } } };
    expect(changedKeys(installed, route(grown, query))).toEqual(['GET /x .items[].phone']);
    expect(changedKeys(listed, route(grown, query))).toEqual([]);
  });

  it('still names a listed key when the route has no `with`', () => {
    const listed = { ...installed, asked: { 'GET /x': { '.items[]': ['phone'] } } };
    expect(changedKeys(listed, route(grown))).toEqual(['GET /x .items[].phone']);
  });
});

// `answers` in installed-answers.json is the closed shapes of the apps already on phones and in
// open tabs: they refuse the whole answer over one key too many or too few. It is never made again
// from newer code; a route leaves it only when no running app holds the strict copy any more. A
// new key goes out only on `with=` and stands in `asked`, once a test shows the plain call leaves
// it out.
describe('the answers installed apps read strictly', () => {
  const file = readFileSync(join(__dirname, 'installed-answers.json'), 'utf8');
  const installed = installedAnswersSchema.parse(JSON.parse(file));
  let contracts: Record<string, RouteContract>;
  beforeAll(async () => {
    contracts = await contractMap();
  }, 60_000);

  it('an app in use refuses a new key: a route sends it only when asked with=', () => {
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
