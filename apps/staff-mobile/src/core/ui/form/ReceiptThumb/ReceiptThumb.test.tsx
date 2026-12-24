import { render, screen } from '@testing-library/react-native';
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
