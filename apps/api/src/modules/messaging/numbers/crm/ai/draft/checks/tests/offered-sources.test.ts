import { describe, expect, it } from 'vitest';
import { offeredSources } from '@/modules/messaging/numbers/crm/ai/draft/checks/offered-sources';

const offered = [
  { id: 'k1', title: 'المواعيد', body: 'a' },
  { id: 'k2', title: 'المعلمات', body: 'b' },
];

describe('offeredSources: the provider may cite only what it was given', () => {
  it('keeps offered ids once, in their order, and drops the rest', () => {
    expect(offeredSources(['k2', 'kX', 'k2', 'k1'], offered).map((k) => k.id)).toEqual([
      'k2',
      'k1',
    ]);
  });

  it('none offered: none kept', () => {
    expect(offeredSources(['k1'], [])).toEqual([]);
  });
});
