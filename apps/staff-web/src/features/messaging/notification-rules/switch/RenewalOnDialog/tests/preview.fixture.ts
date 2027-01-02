import type { RenewalPreview, RenewalPreviewRow } from '@ab/shared';

/** A finished package of an invented child whose family would get the message. */
export const previewRow = (over: Partial<RenewalPreviewRow> = {}): RenewalPreviewRow => ({
  subscription_id: 'p1',
  student: { id: 's1', name: 'ليان التجريبية' },
  ended_at: '2026-12-28T17:00:00Z',
  verdict: 'send',
  last_price: 145,
  last_currency: 'SAR',
  amount: 145,
  currency: 'SAR',
  original: null,
  text: 'انتهت باقة ليان التجريبية\nhttps://api.example.test/pay/xxxxxxxx',
  ...over,
});

export const previewOf = (over: Partial<RenewalPreview> = {}): RenewalPreview => ({
  problems: [],
  rows: [previewRow()],
  total: over.rows?.length ?? 1,
  ...over,
});
