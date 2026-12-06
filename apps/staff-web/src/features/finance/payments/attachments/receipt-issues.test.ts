import { expect, it } from 'vitest';
import { receiptIssues } from './receipt-issues';

const MB = 1024 * 1024;
const file = (type: string, bytes: number) => new File(['x'.repeat(bytes)], 'r', { type });

it('no file or a fitting image: no issue', () => {
  expect(receiptIssues(null, MB)).toEqual([]);
  expect(receiptIssues(file('image/png', 10), MB)).toEqual([]);
});

it('a wrong type or a file over the limit goes under the receipt', () => {
  expect(receiptIssues(file('text/plain', 10), MB)).toEqual([
    { path: 'file', message: 'receipt_type' },
  ]);
  expect(receiptIssues(file('application/pdf', 20), 10)).toEqual([
    { path: 'file', message: 'receipt_too_large' },
  ]);
});
