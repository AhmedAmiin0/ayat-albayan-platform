import en from '@ab/shared/i18n/en.json';
import { describe, expect, it, vi } from 'vitest';
import { listLabel } from '@/features/messaging/inbox/lists/lib/list-label/list-label';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));

describe('listLabel in the English page (docs/65 UX-11)', () => {
  it('shows the automatic lists in English, not their Arabic data names', () => {
    expect(listLabel('مشترك')).toBe('Subscribed');
    expect(listLabel('مُعلّم')).toBe('Teachers');
  });

  it('keeps an Arabic name the staff typed', () => {
    expect(listLabel('دفعات متأخرة')).toBe('دفعات متأخرة');
  });
});
