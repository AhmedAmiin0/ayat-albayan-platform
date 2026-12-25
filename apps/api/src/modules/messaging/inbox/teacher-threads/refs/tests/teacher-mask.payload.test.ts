import { describe, expect, it } from 'vitest';
import { ThreadRefs } from '@/common/infra/crypto/thread-ref';
import { maskForTeacher, NAME_MASK } from '@/modules/messaging/inbox/teacher-threads/refs';

// Synthetic values only (the repo is public).
const keys = new ThreadRefs('test-thread-ref-secret-0123456789abcdef').keys([]);
const read = (interactive_payload: object) => maskForTeacher({ interactive_payload }, keys);
const same = (payload: object) => expect(read(payload)).toEqual({ interactive_payload: payload });

describe('maskForTeacher: what WhatsApp or a family put into a message (R-TCH-03)', () => {
  it('a contact card has no number in any of its fields', () => {
    const card = {
      phones: [{ phone: 'tel 0100 123 4567', type: 'CELL' }],
      emails: [{ email: '01000000123@mail.example', type: 'HOME' }],
      urls: [{ url: 'https://wa.me/201000000123', type: 'WORK' }],
      org: { company: 'مكتب 0100 000 0123' },
      addresses: [{ street: '١٢ ش النيل ت 01000000123', type: 'HOME' }],
    };
    expect(read({ type: 'contacts', contacts: [card] })).toEqual({
      interactive_payload: {
        type: 'contacts',
        contacts: [
          {
            phones: [{ phone: `tel ${NAME_MASK}`, type: 'CELL' }],
            emails: [{ email: `${NAME_MASK}@mail.example`, type: 'HOME' }],
            urls: [{ url: `https://wa.me/${NAME_MASK}`, type: 'WORK' }],
            org: { company: `مكتب ${NAME_MASK}` },
            addresses: [{ street: `١٢ ش النيل ت ${NAME_MASK}`, type: 'HOME' }],
          },
        ],
      },
    });
  });

  it.each([
    [{ location: { url: 'https://wa.me/201000000123' } }, 'https://wa.me/•••'],
    [{ action: { button: 'اتصل 0100 000 0123' } }, 'اتصل •••'],
    [{ action: { sections: [{ rows: [{ id: 'call-01000000123' }] }] } }, 'call-•••'],
    [{ button: { payload: 'tel:201000000123' } }, 'tel:•••'],
    [{ referral: { source_url: 'https://x.example/?p=01000000123' } }, 'https://x.example/?p=•••'],
    [{ nfm_reply: { response_json: '{"phone":"01000000123"}' } }, '{\\"phone\\":\\"•••\\"}'],
  ])('%j loses the number', (payload, shown) => {
    const masked = JSON.stringify(read(payload));
    expect(masked).toContain(`"${shown}"`);
    expect(masked).not.toContain('0123');
  });

  it('what the apps read by keeps its form: a sticker’s hash, ids, places and links', () => {
    same({ type: 'sticker', sticker: { sha256: 'q1w2-01001234567/e3+r4=', animated: false } });
    same({ button: { text: 'تأكيد', payload: 'confirm:12345678-1234-4123-8123-123456789012' } });
    same({ list_reply: { id: 'rate:12345678-1234-4123-8123-123456789012:5', title: 'ممتاز' } });
    same({ location: { latitude: 30.0444196, longitude: 31.2357116, name: 'المسجد' } });
    same({ referral: { source_url: 'https://www.facebook.com/watch/?v=1234567890123456' } });
  });

  it('outside such a payload a key that is no text stays as it is', () => {
    const row = { url: 'https://files.test/out/1759392000000.pdf', button: '1759392000-k3' };
    expect(maskForTeacher(row, keys)).toEqual(row);
  });
});
