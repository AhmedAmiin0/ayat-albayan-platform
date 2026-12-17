import { describe, expect, it } from 'vitest';
import { BASMALA, splitBasmala } from '../index.ts';

const tokens = BASMALA.split(' ');
const [first = '', ...rest] = tokens;
const withShadda = [`${first.slice(0, 1)}\u0651${first.slice(1)}`, ...rest];

describe('splitBasmala', () => {
  it('takes the four basmala tokens off ayah 1 as its heading', () => {
    const out = splitBasmala({ s: 2, a: 1, tokens: [...tokens, 'الٓمٓ'] });
    expect(out).toEqual({ basmala: BASMALA, tokens: ['الٓمٓ'] });
  });

  it('keeps the source spelling of a basmala written with a shadda', () => {
    const out = splitBasmala({ s: 97, a: 1, tokens: [...withShadda, 'إِنَّآ'] });
    expect(out).toEqual({ basmala: withShadda.join(' '), tokens: ['إِنَّآ'] });
  });

  it('counts the basmala of al-Fatiha as its first ayah and gives at-Tawba none', () => {
    expect(splitBasmala({ s: 1, a: 1, tokens })).toEqual({ tokens });
    expect(splitBasmala({ s: 9, a: 1, tokens: ['بَرَآءَةٌ'] })).toEqual({ tokens: ['بَرَآءَةٌ'] });
  });

  it('leaves a basmala inside a later ayah in the text (27:30)', () => {
    const inside = ['وَإِنَّهُۥ', ...tokens];
    expect(splitBasmala({ s: 27, a: 30, tokens: inside })).toEqual({ tokens: inside });
  });

  it('fails when an opening ayah lacks the basmala or holds nothing after it', () => {
    expect(() => splitBasmala({ s: 3, a: 1, tokens: ['الٓمٓ'] })).toThrow(/3:1/);
    expect(() => splitBasmala({ s: 3, a: 1, tokens })).toThrow(/3:1/);
  });
});
