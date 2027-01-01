import { describe, expect, it } from 'vitest';
import type { SearchRow } from '@/modules/messaging/inbox/reads/search/chat-search.repo';
import { teacherRow } from '@/modules/messaging/inbox/reads/search/teacher-rows';
import { OLD_FILE, TYPED } from './search.fakes';

const row = (over: Partial<SearchRow> = {}): SearchRow => ({
  id: 'b0000000-0000-4000-8000-000000000001',
  created_at: '2026-10-01T09:30:00.123456+00:00',
  body: null,
  media_name: null,
  template_key: null,
  direction: 'inbound',
  media_mime: null,
  ...over,
});

describe('teacherRow: a message as a teacher may search it (R-TCH-03, R-MSG-05)', () => {
  it('its text and its file name lose the number, all else stays', () => {
    const typed = row({ body: `رقمها ${TYPED}`, media_name: `سجل ${TYPED}.pdf` });
    expect(teacherRow(typed)).toEqual({ ...typed, body: 'رقمها •••', media_name: 'سجل •••.pdf' });
  });

  it('a row without a number, and one without a text, is the same row', () => {
    const plain = row({ body: 'درس https://quran.test/page/1234567', media_name: 'خطة 2026.pdf' });
    expect(teacherRow(plain)).toEqual(plain);
    expect(teacherRow(row())).toEqual(row());
  });

  it('an old file has no text to search: masked, its link would read as words', () => {
    expect(teacherRow(row(OLD_FILE)).body).toBeNull();
  });

  it('keeps what a hit of the global search adds', () => {
    const hit = { ...row({ body: TYPED }), phone_e164: '+966500000001', display_name: 'أم ياسمين' };
    expect(teacherRow(hit)).toEqual({ ...hit, body: '•••' });
  });
});
