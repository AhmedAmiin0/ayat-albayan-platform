import { readStateSchema } from './read-state.schemas';

test('a read is loading, ready or failed; nothing else', () => {
  expect(readStateSchema.options).toEqual(['error', 'loading', 'ready']);
  expect(readStateSchema.safeParse('stale').success).toBe(false);
});
