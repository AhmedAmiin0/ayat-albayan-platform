import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { RouteContract } from '@/route-map/route-map.types';
import { changedKeys } from './changed-keys.test-util';

const list = z.enum(['held', 'late']);
const answer = (schema: z.ZodType): unknown => z.toJSONSchema(schema, { io: 'input' });
const route = (response: z.ZodType, query?: z.ZodType): Record<string, RouteContract> => ({
  'GET /x': { response: answer(response), ...(query ? { query: answer(query) } : {}) },
});

describe('changedKeys', () => {
  const ids = { 'GET /x': { '.items[]': ['id'] } };
  const installed = { answers: ids, optional: {}, nullable: {}, asked: {} };
  const rows = (shape: z.ZodRawShape) => z.object({ items: z.array(z.object(shape)) });
  const grown = rows({ id: z.string(), phone: z.string().optional() });

  it('names a new key with its route and place', () => {
    expect(changedKeys(installed, route(grown))).toEqual(['GET /x .items[].phone']);
  });

  it('names a new key of a map with fixed keys', () => {
    const totals = { ...installed, answers: { 'GET /x': { '.totals': ['held'] } } };
    const map = z.object({ totals: z.record(list, z.int()) });
    expect(changedKeys(totals, route(map))).toEqual(['GET /x .totals.late']);
  });

  it('names a key that is gone, with its place or its whole route too', () => {
    const gone = ['GET /x .items[].id is gone'];
    expect(changedKeys(installed, route(rows({})))).toEqual(gone);
    expect(changedKeys(installed, route(z.object({ extra: z.string() })))).toEqual(gone);
    expect(changedKeys(installed, {})).toEqual(gone);
  });

  it('names a key the answer may now leave out, send as null, or both', () => {
    const [missing, none] = ['GET /x .items[].id may be missing', 'GET /x .items[].id may be null'];
    const id = z.string();
    expect(changedKeys(installed, route(rows({ id: id.optional() })))).toEqual([missing]);
    const nullables = [id.nullable(), list.nullable(), z.null(), z.unknown()];
    const found = nullables.map((value) => changedKeys(installed, route(rows({ id: value }))));
    expect(found).toEqual(nullables.map(() => [none]));
    expect(changedKeys(installed, route(rows({ id: id.nullish() })))).toEqual([missing, none]);
  });

  it('names the keys of a map that may now be missing or null', () => {
    const totals = { ...installed, answers: { 'GET /x': { '.totals': ['held', 'late'] } } };
    const map = z.object({ totals: z.partialRecord(list, z.int().nullable()) });
    const changes = [
      'held may be missing',
      'late may be missing',
      'held may be null',
      'late may be null',
    ];
    expect(changedKeys(totals, route(map))).toEqual(changes.map((c) => `GET /x .totals.${c}`));
  });

  it('lets a key be missing or null where the installed copy reads it so', () => {
    const loose = { ...installed, optional: ids, nullable: ids };
    expect(changedKeys(loose, route(rows({ id: z.string().nullish() })))).toEqual([]);
    expect(changedKeys(loose, route(rows({ id: z.string() })))).toEqual([]);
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
