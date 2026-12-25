import { render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { t, palette } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { ReceiptPicker } from '@/core/ui/form/ReceiptPicker';
import { AttachmentRow } from './AttachmentRow';
import type { Attachment } from './attachments';

jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
const m = t.payments.mobile;
const slip: Receipt = {
  uri: 'file:///cache/slip.pdf',
  name: 'slip.pdf',
  mime: 'application/pdf',
  bytes: new ArrayBuffer(0),
  size: 10,
};

const cellLabels = () =>
  screen
    .getAllByTestId('button-row-cell')
    .map((cell) => within(cell).getByRole('button').props.accessibilityLabel);

test('docs/07 «الأزرار»: the receipt picker is one ButtonRow: camera, photos, PDF', async () => {
  await render(<ReceiptPicker receipt={null} onChange={jest.fn()} />);
  expect(cellLabels()).toEqual([m.takePhoto, m.pickPhoto, m.pickPdf]);
});

test('a PDF among the bank attachments is a named tile, never a picture', async () => {
  const text = { attachmentN: 'مرفق {n}', attachmentRemove: 'x' };
  const item: Attachment = { kind: 'file', receipt: slip };
  await render(<AttachmentRow item={item} n={1} text={text} onRemove={jest.fn()} />);
  const tile = m.pdfPicked.replace('{name}', 'slip.pdf');
  expect(screen.getByLabelText(tile, { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByTestId('receipt-picture')).toBeNull();
});

test('«احذف المرفق» is a danger button in its own cell (never a shrink-wrapped ghost)', async () => {
  const item: Attachment = { kind: 'chat', messageId: 'w1', path: 'a/b.jpg' };
  const text = {
    attachmentN: t.payments.attachmentN,
    attachmentRemove: t.payments.attachmentRemove,
  };
  await render(<AttachmentRow item={item} n={1} text={text} onRemove={jest.fn()} />);
  const cell = screen.getByTestId('attachment-remove');
  expect(StyleSheet.flatten(cell.props.style)).toMatchObject({ flex: 1 });
  const button = within(cell).getByRole('button');
  expect(StyleSheet.flatten(button.props.style)).toMatchObject({ borderColor: palette.light.bad });
});
