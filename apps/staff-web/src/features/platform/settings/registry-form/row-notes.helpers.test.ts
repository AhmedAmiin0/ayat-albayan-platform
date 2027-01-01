import { locale, t } from '@ab/web-kit';
import { expect, it } from 'vitest';
import { formatDateTime } from '@/features/sales/leads';
import { changedLine } from './row-notes.helpers';

const updatedAt = '2026-10-04T14:00:00.000Z';
const CLOCK = { cycle: '24', locale } as const;
const change = { updatedAt, updatedBy: null };
const at = formatDateTime(updatedAt, CLOCK);

it('names who changed the value, or only when where the server does not know them', () => {
  const named = t.config.changedBy.replace('{name}', 'هدى').replace('{at}', at);
  expect(changedLine({ ...change, updatedByName: 'هدى' }, CLOCK)).toBe(named);
  const unnamed = t.config.changed.replace('{at}', at);
  expect(changedLine({ ...change, updatedByName: null }, CLOCK)).toBe(unnamed);
});
