import { describe, expect, it } from 'vitest';
import { roomKindSchema, roomTargetSchema } from './schemas';

const ID = '7f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b';

describe('roomTargetSchema', () => {
  it('names the two rooms a recording or a join belongs to', () => {
    expect(roomKindSchema.options).toEqual(['lesson', 'meeting']);
  });

  it('takes a lesson or a meeting with its id', () => {
    expect(roomTargetSchema.parse({ kind: 'meeting', id: ID })).toEqual({ kind: 'meeting', id: ID });
  });

  it('refuses any other room kind', () => {
    expect(roomTargetSchema.safeParse({ kind: 'class', id: ID }).success).toBe(false);
  });
});
