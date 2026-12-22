import type { CsvDecoded } from './csv.types';
import { decodeUtf8 } from './utf8';
import { decodeWindows1256 } from './windows-1256';

const BOM = [0xef, 0xbb, 0xbf] as const;

const startsWithBom = (bytes: Uint8Array): boolean => BOM.every((byte, i) => bytes[i] === byte);

/** UTF-8 when the bytes are valid UTF-8 (a BOM dropped), else windows-1256 (docs/77 «Import»). */
export function decodeCsv(bytes: Uint8Array): CsvDecoded {
  const body = startsWithBom(bytes) ? bytes.subarray(BOM.length) : bytes;
  const text = decodeUtf8(body);
  return text === null
    ? { text: decodeWindows1256(body), encoding: 'windows-1256' }
    : { text, encoding: 'utf-8' };
}
