import { describe, expect, it } from 'vitest';
import { STOP_PHRASES } from '../../quick-reply';
import { optOutAsked } from '../opt-out-asked';

// Property tests over generated messages (a seeded generator: every run sees the same cases).

function generator(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

const RUNS = 300;
const random = generator(7);
const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
const PADDING = ['', ' ', '  ', '.', '!', '؟', '،', '\n'];
const WORDS = ['السلام', 'عليكم', 'الحلقة', 'please', 'شكرا', 'ابني', 'غدا', 'الرسائل'];
const LETTER_VARIANTS: Record<string, string> = { ا: 'أ', ي: 'ى', ه: 'ة' };
const vary = (text: string): string =>
  text
    .split('')
    .map((c) => (random() < 0.5 ? (LETTER_VARIANTS[c] ?? c) : c))
    .join('');
const sender = () => pick(['family', 'other'] as const);

describe('optOutAsked properties', () => {
  it('a stop phrase alone, with any spelling variant or padding, is never «no»', () => {
    for (let i = 0; i < RUNS; i += 1) {
      const text = `${pick(PADDING)}${vary(pick(STOP_PHRASES))}${pick(PADDING)}`;
      const answer = optOutAsked({ text, button: null, sender: sender(), answersMarketing: false });
      expect(answer, text).not.toBe('no');
    }
  });

  it('a stop phrase with any other word around it is never a stop', () => {
    for (let i = 0; i < RUNS; i += 1) {
      const text = `${pick(WORDS)} ${pick(STOP_PHRASES)} ${random() < 0.5 ? pick(WORDS) : ''}`;
      const answersMarketing = random() < 0.5;
      const answer = optOutAsked({ text, button: null, sender: sender(), answersMarketing });
      expect(answer, text).toBe('no');
    }
  });

  it('a reply to a marketing message is never left to staff', () => {
    for (let i = 0; i < RUNS; i += 1) {
      const text = random() < 0.5 ? pick(STOP_PHRASES) : pick(WORDS);
      const answer = optOutAsked({ text, button: null, sender: sender(), answersMarketing: true });
      expect(answer, text).not.toBe('ask_staff');
    }
  });

  it('our stop button wins over any text', () => {
    for (let i = 0; i < RUNS; i += 1) {
      const text = `${pick(WORDS)} ${pick(WORDS)}`;
      const answer = optOutAsked({
        text,
        button: 'stop:x',
        sender: sender(),
        answersMarketing: false,
      });
      expect(answer).toBe('stop');
    }
  });
});
