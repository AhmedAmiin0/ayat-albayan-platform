import { t } from '@ab/web-kit';
import { expect, it } from 'vitest';
import { ownerOf, ownerOptions } from './owner-filter.helpers';

const SALMA = { id: 'a2000000-0000-4000-8000-000000000002', name: 'سلمى' };

it('all, mine and nobody come before the people', () => {
  const { all, mine, none } = t.crm.pipeline.owner;
  expect(ownerOptions([SALMA]).map((o) => o.label)).toEqual([all, mine, none, 'سلمى']);
});

it('the picked value is the filter; anything unknown is everybody', () => {
  expect(ownerOf('mine')).toBe('mine');
  expect(ownerOf(SALMA.id)).toBe(SALMA.id);
  expect(ownerOf('whatever')).toBe('all');
});
