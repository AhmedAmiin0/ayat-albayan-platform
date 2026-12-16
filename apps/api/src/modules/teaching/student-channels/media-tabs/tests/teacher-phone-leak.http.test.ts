import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { messageRow, ST } from '@/modules/teaching/student-channels/channel.fakes';
import { messageAt, resourceAt } from './media.builder';
import { mediaApp } from './media-tabs.fakes';

type App = Awaited<ReturnType<typeof mediaApp>>;
const TEACHER = `/teachers/me/channels/${ST}`;
const PORTAL = `/portal/students/${ST}/channel`;

/** One phone in every way a family writes it. */
const E164_PHONE = '+201001234567';
const SPACED = '0100 123 4567';
const DASHED = '966-50-123-4567';
const ARABIC = '٠١٠٠١٢٣٤٥٦٧';
const CORES = ['1001234567', '100 123 4567', '50-123-4567', '١٠٠١٢٣٤٥٦٧'];
const E164 = /\+[1-9]\d{7,14}/;

/** The text fields of an answer: a name, a title, a body (ids, instants and links aside). */
const TEXT_KEYS = new Set(['body', 'title', 'name', 'sender_name', 'student_name']);
const texts = (json: string): string[] => {
  const found: string[] = [];
  JSON.parse(json, (key, value: unknown) => {
    if (TEXT_KEYS.has(key) && typeof value === 'string') found.push(value);
    return value;
  });
  return found;
};

/**
 * docs/72 Part 7 item 6: a teacher never reads a phone (names, file names, texts, links). Links
 * are content, so a link that holds a phone is left out for a teacher rather than masked.
 */
describe('a teacher never reads a family phone in the chat or its saved media', () => {
  let t: App;
  beforeAll(async () => {
    t = await mediaApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.queries.isOpen.mockResolvedValue(true);
    t.people.names.mockResolvedValue(
      new Map([
        ['p-g', `أم سلمى ${E164_PHONE}`],
        ['p-t1', 'أبرار'],
      ]),
    );
  });

  const leaks = (json: string): string[] => [
    ...CORES.filter((core) => json.includes(core)),
    ...(E164.test(json) ? ['e164'] : []),
  ];

  it('the media tabs: file names, resource titles and links', async () => {
    t.repo.messages.mockResolvedValue([
      messageAt('m1', 5, { attachment_name: `${E164_PHONE}.jpg` }),
      messageAt('m2', 4, { kind: 'text', body: `https://wa.me/${E164_PHONE} ${SPACED}` }),
    ]);
    t.repo.resources.mockResolvedValue([resourceAt('r1', 3, { title: `واجب ${ARABIC}` })]);
    for (const tab of ['photos', 'files', 'links', 'voices']) {
      const res = await t.call('GET', `${TEACHER}/media?tab=${tab}&group=by_lesson`, 'teacher');
      expect([tab, res.statusCode, leaks(res.body)]).toEqual([tab, 200, []]);
    }
  });

  it('the thread: sender and quoted names, file names, texts and the header people', async () => {
    t.queries.page.mockResolvedValueOnce([
      messageRow({ body: `اتصل على ${SPACED} أو ${DASHED}` }),
      messageRow({
        ...{ id: 'm2', kind: 'pdf', body: '', attachment_path: 'c/f.pdf' },
        ...{ attachment_name: `${ARABIC}.pdf`, attachment_mime: 'application/pdf' },
        ...{ attachment_size: 9, quote_kind: 'text', reply_to_id: 'm1' },
        ...{ quote_body: E164_PHONE, quote_sender_name: E164_PHONE, quote_sender_role: 'guardian' },
      }),
    ]);
    t.reads.marks.mockResolvedValueOnce([]);
    const res = await t.call('GET', `${TEACHER}/messages`, 'teacher');
    expect(res.statusCode).toBe(200);
    expect(leaks(res.body)).toEqual([]);
    expect(texts(res.body).some((s) => s.includes('•••'))).toBe(true);
  });

  it('the family reads its own chat as written', async () => {
    t.queries.page.mockResolvedValueOnce([messageRow({ body: `رقمي ${E164_PHONE}` })]);
    const res = await t.call('GET', `${PORTAL}/messages`, 'guardian');
    expect(res.json().messages[0].body).toBe(`رقمي ${E164_PHONE}`);
  });
});
