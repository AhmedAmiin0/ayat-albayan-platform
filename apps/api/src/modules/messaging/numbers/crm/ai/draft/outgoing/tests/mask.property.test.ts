import { describe, expect, it } from 'vitest';
import { maskForProvider } from '@/modules/messaging/numbers/crm/ai/draft/outgoing/mask';

/** A small seeded generator: the same texts on every run, no new dependency. */
function* texts(seed: number, count: number): Generator<{ text: string; secrets: string[] }> {
  let s = seed;
  const next = (n: number) => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s % n;
  };
  const AR = '٠١٢٣٤٥٦٧٨٩';
  const digits = (n: number, arabic: boolean) =>
    Array.from({ length: n }, () => (arabic ? (AR[next(10)] ?? '٠') : String(next(10)))).join('');
  const glue = () => [' ', '-', ''][next(3)] ?? '';
  const words = ['السلام عليكم', 'متى', 'hello', 'نريد', 'حلقة', 'please'];
  for (let i = 0; i < count; i += 1) {
    const arabic = next(2) === 1;
    const phone = `${next(2) ? '+' : ''}${digits(3, arabic)}${glue()}${digits(3, arabic)}${glue()}${digits(4, arabic)}`;
    const mail = `p${digits(3, false)}@example.org`;
    const code = `AB-${digits(4, false)}`;
    const secrets = [phone, mail, code];
    const word = () => words[next(words.length)] ?? '';
    yield { text: [word(), phone, word(), mail, code, word()].join(' '), secrets };
  }
}

describe('maskForProvider, over many invented texts', () => {
  it('never lets a phone, an e-mail or a student code through', () => {
    for (const { text, secrets } of texts(42, 300)) {
      const out = maskForProvider(text);
      for (const secret of secrets) expect(out).not.toContain(secret);
      expect(out).not.toMatch(/\p{Nd}(?:[\s-]*\p{Nd}){6,}/u);
    }
  });

  it('is stable: masking a masked text changes nothing', () => {
    for (const { text } of texts(7, 200)) {
      const once = maskForProvider(text);
      expect(maskForProvider(once)).toBe(once);
    }
  });

  it('never grows a text past 500 characters', () => {
    for (const { text } of texts(3, 100)) {
      expect(maskForProvider(text.repeat(20)).length).toBeLessThanOrEqual(500);
    }
  });
});
