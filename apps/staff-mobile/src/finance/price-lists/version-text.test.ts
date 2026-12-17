import { t } from '@ab/mobile-kit';
import { publishedText, versionTitle } from '@/finance/price-lists/version-text';

const w = t.mobilePriceLists;

test('a version reads by its number', () => {
  expect(versionTitle(3)).toBe(w.versionN.replace('{n}', '3'));
});

test('the published day is the viewer’s: late UTC evening is the next day in Riyadh', () => {
  const at = '2026-12-16T22:30:00Z';
  const riyadh = publishedText(at, { tz: 'Asia/Riyadh', locale: 'ar' });
  const utc = publishedText(at, { tz: 'UTC', locale: 'ar' });
  expect(riyadh).toMatch(/^نُشرت في .*17/);
  expect(utc).toMatch(/^نُشرت في .*16/);
});
