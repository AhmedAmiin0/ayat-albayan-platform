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
    const url = new URL(
      reportFileUrl({ origin: 'https://a.test', publicId: PUBLIC_ID, fileId: FILE }),
    );
    expect(reportPageSearchSchema.parse(Object.fromEntries(url.searchParams))).toEqual({
      file: FILE,
    });
  });
});

describe('reportPageSearchSchema', () => {
  it('drops a missing or malformed file id instead of failing the page', () => {
    expect(reportPageSearchSchema.parse({})).toEqual({ file: undefined });
    for (const file of ['nope', 42, null, `${FILE}x`])
      expect(reportPageSearchSchema.parse({ file })).toEqual({ file: undefined });
  });
});
