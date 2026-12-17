import { describe, expect, it } from 'vitest';
import { filesListHtml } from './pdf-files-html';

const URL_1 = 'https://app.test/report/r1?file=f1';

describe('filesListHtml', () => {
  it('links each file by its number, then its kind and size', () => {
    const html = filesListHtml([{ n: 1, kind: 'audio', mb: '2.5', url: URL_1 }]);
    expect(html).toContain(`<a href="${URL_1}">مرفق 1</a>`);
    expect(html).toContain('تسجيل صوتي · <bdi dir="ltr" class="ltr">2.5</bdi> ميغابايت');
  });

  it('tells the family the WhatsApp code comes first', () => {
    expect(filesListHtml([{ n: 1, kind: 'pdf', mb: '1.0', url: URL_1 }])).toContain(
      'يُفتح كل مرفق من صفحة التقرير بعد إدخال رمز التحقق',
    );
  });

  it('escapes the link, so a quote cannot leave the attribute', () => {
    const html = filesListHtml([{ n: 1, kind: 'image', mb: '1.0', url: 'https://a.test/"x' }]);
    expect(html).toContain('href="https://a.test/&quot;x"');
  });

  it('prints nothing without files', () => {
    expect(filesListHtml([])).toBe('');
  });
});
