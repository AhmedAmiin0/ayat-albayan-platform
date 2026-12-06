import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { listLabel } from '@/features/messaging/inbox/lists/lib/list-label/list-label';

const L = t.inbox.lists;

describe('listLabel (docs/65 UX-11)', () => {
  it('names the two automatic lists in the page language', () => {
    expect(listLabel('مشترك')).toBe(L.autoName.subscribed);
    expect(listLabel('معلم')).toBe(L.autoName.teachers);
  });

  it('matches the seeded name whatever its tashkeel or spacing', () => {
    expect(listLabel(' مُعلّم ')).toBe(L.autoName.teachers);
  });

  it('keeps a typed or renamed list name as typed', () => {
    expect(listLabel('Payments due')).toBe('Payments due');
    expect(listLabel('مشتركون جدد')).toBe('مشتركون جدد');
  });
});
