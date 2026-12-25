import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { maskForTeacher, NAME_MASK } from '@/modules/messaging/inbox/teacher-threads/refs';

// Synthetic values only (the repo is public).
const keys = new ThreadRefs('test-thread-ref-secret-0123456789abcdef').keys([]);
const read = (view: object) => maskForTeacher(view, keys);
const LESSON = '12345678-1234-4123-8123-123456789012';

describe('maskForTeacher: what stands behind the buttons of a sent template (R-TCH-03)', () => {
  it.each([
    ['اتصل 0100 000 0123 الآن', `اتصل ${NAME_MASK} الآن`],
    ['tel:201000000123', `tel:${NAME_MASK}`],
    ['+201000000123', NAME_MASK],
    ['https://wa.me/201000000123', `https://wa.me/${NAME_MASK}`],
    ['call-٠١٠٠٠٠٠٠١٢٣', `call-${NAME_MASK}`],
  ])('«%s» loses the number wherever a button holds it', (typed, shown) => {
    const params = (value: string) => ({
      ...{ button: value, buttons: [value], payloads: [value], crm: { buttons: [value] } },
      document: { bucket: 'out', path: value, filename: 'r.pdf' },
    });
    const block = (value: string) => ({ buttons: [{ type: 'url', text: 'x', url: value }] });
    expect(read({ template_params: params(typed), template: block(typed) })).toEqual({
      template_params: params(shown),
      template: block(shown),
    });
  });

  it('a token, a lesson, a meeting and a day behind a button stay byte for byte', () => {
    const whole = [
      ...['da45eec8a4b04dce824527706a9177cf', `confirm:${LESSON}`, `teacher/lessons/${LESSON}`],
      ...['abc-defg-hij', 'ab-sara-1759392000', 'out/1759392000000/r.pdf', '123456'],
      ...['https://zoom.us/j/81234567890?pwd=abc', 'https://files.test/2026/12/16/20261216.pdf'],
    ];
    const view = {
      template_params: { buttons: whole, payloads: whole, crm: { buttons: whole } },
      template: { buttons: whole.map((url) => ({ type: 'url', text: 'x', url })) },
    };
    expect(read(view)).toEqual(view);
  });

  it('the same keys outside a template are no buttons: a signed file’s link stays whole', () => {
    const file = {
      url: 'https://files.test/sign/a.pdf?token=01000000123',
      path: 'a/01000000123.pdf',
    };
    expect(read(file)).toEqual(file);
  });
});
