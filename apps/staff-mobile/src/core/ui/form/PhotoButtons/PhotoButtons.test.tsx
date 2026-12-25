import { RECEIPT_MAX_BYTES } from '@ab/money';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { pickReceipt, type Receipt } from '@/core/lib/receipts/receipt';
import { PhotoButtons } from './PhotoButtons';

jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
const labels = { camera: 'cam', library: 'lib', pdf: 'pdf', tooLarge: 'big' };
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

test('camera, gallery and PDF are one ButtonRow, in the caller’s words', async () => {
  await render(<PhotoButtons {...labels} onPicked={jest.fn()} />);
  expect(cellLabels()).toEqual(['cam', 'lib', 'pdf']);
});

test('a PDF over the limit is refused before the upload', async () => {
  const receipt = { ...slip, size: RECEIPT_MAX_BYTES + 1 };
  jest.mocked(pickReceipt).mockResolvedValue(receipt);
  const onPicked = jest.fn();
  await render(<PhotoButtons {...labels} onPicked={onPicked} />);
  await fireEvent.press(screen.getByRole('button', { name: 'pdf' }));
  expect(await screen.findByText('big')).toBeTruthy();
  expect(pickReceipt).toHaveBeenCalledWith('pdf', expect.anything());
  expect(onPicked).not.toHaveBeenCalled();
});
