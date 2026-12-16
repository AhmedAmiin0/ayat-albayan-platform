import { describe, expect, it } from 'vitest';
import { lessonResourceCreateSchema } from '../lesson-resources.schemas';

const LESSON = '0b6c1d2e-3f40-4a51-8b62-7c8d9e0f1a2b';
const parse = (body: object) => lessonResourceCreateSchema.safeParse(body);
const fileBody = {
  kind: 'file',
  name: 'sheet.pdf',
  mime: 'application/pdf',
  size: 1000,
  path: `${LESSON}/a.pdf`,
};

describe('lesson resource create body', () => {
  it('takes an https link with a title', () => {
    const parsed = parse({ kind: 'link', title: 'سورة الملك', url: 'https://quran.com/67' });
    expect(parsed.success).toBe(true);
  });

  it.each(['http://quran.com/67', 'javascript:alert(1)', 'ftp://x.org/a', 'not a url'])(
    'refuses the link %s',
    (url) => {
      expect(parse({ kind: 'link', title: 't', url }).success).toBe(false);
    },
  );

  it('refuses a link over 2000 characters', () => {
    const url = `https://x.org/${'a'.repeat(2000)}`;
    expect(parse({ kind: 'link', title: 't', url }).success).toBe(false);
  });

  it('cleans a title of bidi and control characters and caps it at 120', () => {
    const parsed = parse({ kind: 'link', title: `‮${'ب'.repeat(130)}`, url: 'https://x.org' });
    expect(parsed.success && parsed.data.title).toBe('ب'.repeat(120));
  });

  it('refuses a title that is empty once cleaned', () => {
    expect(parse({ kind: 'link', title: ' ‮ ', url: 'https://x.org' }).success).toBe(false);
  });

  it('takes a file with no title and cleans its name', () => {
    const parsed = parse({ ...fileBody, name: '‮fdp.exe' });
    expect(parsed.success && parsed.data.kind === 'file' && parsed.data.name).toBe('fdp.exe');
  });

  it('refuses a file over its type cap and a voice note that is not audio', () => {
    expect(parse({ ...fileBody, mime: 'image/png', size: 11 * 1024 * 1024 }).success).toBe(false);
    const voice = { ...fileBody, kind: 'voice', title: 'v', duration_ms: 1000 };
    expect(parse(voice).success).toBe(false);
  });

  it('takes a voice note with its length, refuses one over an hour', () => {
    const voice = { kind: 'voice', title: 'v', mime: 'audio/mp4', size: 10, path: 'p/a.m4a' };
    expect(parse({ ...voice, duration_ms: 1000 }).success).toBe(true);
    expect(parse({ ...voice, duration_ms: 3_600_001 }).success).toBe(false);
  });

  it('refuses a field the contract does not know (a link with a path, a phone)', () => {
    expect(parse({ kind: 'link', title: 't', url: 'https://x.org', path: 'a/b' }).success).toBe(
      false,
    );
    expect(parse({ ...fileBody, phone: '+966500000000' }).success).toBe(false);
  });
});
