import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { ReceiptThumb } from './ReceiptThumb';

const photo: Receipt = {
  uri: 'file:///cache/slip.jpg',
  mime: 'image/jpeg',
  bytes: new ArrayBuffer(0),
  size: 10,
};
const pdf: Receipt = {
  ...photo,
  uri: 'file:///cache/slip.pdf',
  mime: 'application/pdf',
  name: 'تحويل البنك.pdf',
};
const named = (name: string) => t.payments.mobile.pdfPicked.replace('{name}', name);

test('a photo is drawn as a picture under its label', async () => {
  await render(<ReceiptThumb receipt={photo} label="الإيصال" />);
  expect(screen.getByTestId('receipt-picture').props.source).toEqual({ uri: photo.uri });
  expect(screen.getByLabelText('الإيصال')).toBeTruthy();
});

test('a PDF is drawn as a named tile, never as a picture', async () => {
  await render(<ReceiptThumb receipt={pdf} label="الإيصال" />);
  expect(screen.getByLabelText(named('تحويل البنك.pdf'))).toBeTruthy();
  expect(screen.getByText('تحويل البنك.pdf')).toBeTruthy();
  expect(screen.queryByTestId('receipt-picture')).toBeNull();
});

test('small, in a row that already says a name: the tile only, its name for a screen reader', async () => {
  await render(<ReceiptThumb receipt={pdf} label="مرفق 1" small />);
  expect(screen.getByLabelText(named('تحويل البنك.pdf'))).toBeTruthy();
  expect(screen.queryByText('تحويل البنك.pdf')).toBeNull();
});

test('a PDF without a name takes the label', async () => {
  await render(<ReceiptThumb receipt={{ ...pdf, name: undefined }} label="مرفق 1" small />);
  expect(screen.getByLabelText(named('مرفق 1'))).toBeTruthy();
});

test('small: «PDF» stops growing with the phone’s text while it still fits on one line', async () => {
  await render(<ReceiptThumb receipt={pdf} label="مرفق 1" small />);
  expect(screen.getByText(t.inbox.pdf.type).props.maxFontSizeMultiplier).toBe(1.3);
});

test('large: the tile grows with the phone’s text, so the name never runs over it', async () => {
  await render(<ReceiptThumb receipt={pdf} label="الإيصال" />);
  const tile = StyleSheet.flatten(screen.getByLabelText(named('تحويل البنك.pdf')).props.style);
  expect(tile).toMatchObject({ minHeight: 160 });
  expect(tile).not.toHaveProperty('height');
  expect(screen.getByText(t.inbox.pdf.type).props.maxFontSizeMultiplier).toBeUndefined();
});
