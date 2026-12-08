import { describe, expect, it } from 'vitest';
import { reportPageSearchSchema } from './page';
import { reportFileUrl } from './page-link';

const FILE = '00000000-0000-4000-8000-0000000000a1';
const PUBLIC_ID = '0123456789abcdef0123456789abcdef';

describe('reportFileUrl', () => {
  it('links one file through the report page, never to its storage', () => {
    const url = reportFileUrl({ origin: 'https://app.test', publicId: PUBLIC_ID, fileId: FILE });
    expect(url).toBe(`https://app.test/report/${PUBLIC_ID}?file=${FILE}`);
  });

  it('gives a search the page reads back to the same file', () => {
    const url = reportFileUrl({ origin: 'https://a.test', publicId: PUBLIC_ID, fileId: FILE });
    const file = decodeURIComponent(url.split('?file=')[1] ?? '');
    expect(reportPageSearchSchema.parse({ file })).toEqual({ file: FILE });
  });

  it('escapes an id that is not URL-safe, so it cannot add a parameter', () => {
    const url = reportFileUrl({ origin: 'https://a.test', publicId: PUBLIC_ID, fileId: 'a&b=c' });
    expect(url.endsWith('?file=a%26b%3Dc')).toBe(true);
  });
});

describe('reportPageSearchSchema', () => {
  it('drops a missing or malformed file id instead of failing the page', () => {
    expect(reportPageSearchSchema.parse({})).toEqual({ file: undefined });
    for (const file of ['nope', 42, null, `${FILE}x`])
      expect(reportPageSearchSchema.parse({ file })).toEqual({ file: undefined });
  });
});
