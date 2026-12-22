import { describe, expect, it } from 'vitest';
import { decodeCsv } from '..';
import { WINDOWS_1256_HIGH } from '../windows-1256';
import { utf8 } from './utf8-bytes';

const bytes = (...values: number[]): Uint8Array => Uint8Array.from(values);
/** The windows-1256 byte of each code point, read back from the table under test. */
const cp1256 = (text: string): Uint8Array =>
  Uint8Array.from({ length: text.length }, (_, i) => {
    const code = text.charCodeAt(i);
    return code < 0x80 ? code : 0x80 + WINDOWS_1256_HIGH.indexOf(code);
  });

describe('decodeCsv: UTF-8', () => {
  it('reads plain ASCII as UTF-8', () => {
    expect(decodeCsv(utf8('name,phone\n'))).toEqual({ text: 'name,phone\n', encoding: 'utf-8' });
  });

  it('reads Arabic, two-byte and three-byte letters and a four-byte symbol', () => {
    const text = 'الاسم,é,€,𝄞';
    expect(decodeCsv(utf8(text))).toEqual({ text, encoding: 'utf-8' });
  });

  it('strips a UTF-8 byte-order mark', () => {
    expect(decodeCsv(bytes(0xef, 0xbb, 0xbf, 0x61))).toEqual({ text: 'a', encoding: 'utf-8' });
  });

  it('strips only a whole BOM', () => {
    expect(decodeCsv(bytes(0xef, 0xbb, 0x41))).toEqual({
      text: '\u00ef\u00bbA',
      encoding: 'windows-1256',
    });
  });

  it('keeps a BOM-looking sequence that is not at the start', () => {
    expect(decodeCsv(bytes(0x61, 0xef, 0xbb, 0xbf)).text).toBe('a\uFEFF');
  });

  it('reads an empty file and a lone BOM as empty UTF-8 text', () => {
    expect(decodeCsv(bytes())).toEqual({ text: '', encoding: 'utf-8' });
    expect(decodeCsv(bytes(0xef, 0xbb, 0xbf))).toEqual({ text: '', encoding: 'utf-8' });
  });

  it('reads a long file in one piece', () => {
    const text = 'س,'.repeat(40_000);
    expect(decodeCsv(utf8(text)).text).toBe(text);
  });

  it('reads the highest code point and the edges around the surrogates', () => {
    const text = '\u{10FFFF}\uD7FF\uE000\u0080\u07FF\u0800\uFFFF\u{10000}';
    expect(decodeCsv(utf8(text))).toEqual({ text, encoding: 'utf-8' });
  });
});

describe('decodeCsv: not UTF-8 falls back to windows-1256', () => {
  it.each([
    ['a lone continuation byte', bytes(0x80)],
    ['two continuation bytes', bytes(0x82, 0x80)],
    ['a cut two-byte letter', bytes(0xd8)],
    ['a cut three-byte letter', bytes(0xe2, 0x82)],
    ['a lead followed by ASCII', bytes(0xc3, 0x41)],
    ['an overlong two-byte form', bytes(0xc0, 0xaf)],
    ['an overlong two-byte form at C1', bytes(0xc1, 0xbf)],
    ['an overlong three-byte form', bytes(0xe0, 0x80, 0xaf)],
    ['an overlong four-byte form', bytes(0xf0, 0x8f, 0xbf, 0xbf)],
    ['an encoded surrogate', bytes(0xed, 0xa0, 0x80)],
    ['the last encoded surrogate', bytes(0xed, 0xbf, 0xbf)],
    ['a code point above U+10FFFF', bytes(0xf4, 0x90, 0x80, 0x80)],
    ['a lead byte F5', bytes(0xf5, 0x80, 0x80, 0x80)],
    ['a lead byte FF', bytes(0xff)],
  ])('%s', (_, input) => {
    expect(decodeCsv(input).encoding).toBe('windows-1256');
  });

  it('decodes Arabic letters written by Excel in windows-1256', () => {
    const text = 'الاسم,رقم الجوال؛ ملاحظة،ـ';
    expect(decodeCsv(cp1256(text))).toEqual({ text, encoding: 'windows-1256' });
  });

  it('maps every byte of the high half to its own character', () => {
    const high = Uint8Array.from({ length: 128 }, (_, i) => 0x80 + i);
    expect(WINDOWS_1256_HIGH).toHaveLength(128);
    expect(new Set(WINDOWS_1256_HIGH).size).toBe(128);
    expect(decodeCsv(high)).toEqual({
      text: String.fromCodePoint(...WINDOWS_1256_HIGH),
      encoding: 'windows-1256',
    });
  });

  it.each([
    [0x80, '€'],
    [0x81, 'پ'],
    [0x98, 'ک'],
    [0xa1, '،'],
    [0xba, '؛'],
    [0xbf, '؟'],
    [0xc1, 'ء'],
    [0xc7, 'ا'],
    [0xd6, 'ض'],
    [0xd7, '×'],
    [0xd8, 'ط'],
    [0xdc, 'ـ'],
    [0xdf, 'ك'],
    [0xe1, 'ل'],
    [0xe3, 'م'],
    [0xec, 'ى'],
    [0xed, 'ي'],
    [0xf0, '\u064B'],
    [0xfa, '\u0652'],
    [0xfd, '\u200E'],
    [0xfe, '\u200F'],
    [0xff, 'ے'],
  ])('reads byte %d as the code page letter', (byte, letter) => {
    expect(decodeCsv(bytes(byte)).text).toBe(letter);
  });

  it('keeps the low half as ASCII', () => {
    expect(decodeCsv(bytes(0x41, 0x2c, 0x7f, 0xc7)).text).toBe('A,\u007fا');
  });

  it('drops a BOM before a windows-1256 body', () => {
    expect(decodeCsv(bytes(0xef, 0xbb, 0xbf, 0xc7))).toEqual({
      text: 'ا',
      encoding: 'windows-1256',
    });
  });

  it('decodes a long windows-1256 file', () => {
    const input = new Uint8Array(30_000).fill(0xc7);
    expect(decodeCsv(input).text).toBe('ا'.repeat(30_000));
  });
});
