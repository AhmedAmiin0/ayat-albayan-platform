import { act, renderHook, waitFor } from '@testing-library/react-native';
import { RECEIPT_MAX_BYTES } from '@ab/money';
import { t } from '@ab/mobile-kit';
import { pickReceipt, type Receipt } from './receipt';
import { receiptProblemSchema, type ReceiptProblem } from './receipt-problem.schemas';
import { useReceiptPick } from './use-receipt-pick';

jest.mock('./receipt', () => ({ pickReceipt: jest.fn() }));
const picker = jest.mocked(pickReceipt);
const photo = (size: number): Receipt => ({
  uri: 'file:///cache/slip.jpg',
  mime: 'image/jpeg',
  bytes: new ArrayBuffer(0),
  size,
});

const refuseWith =
  (problem: ReceiptProblem): typeof pickReceipt =>
  async (_source, rules) => {
    rules?.onRefused(problem);
    return null;
  };

const shown = async () => {
  const onPicked = jest.fn();
  const { result } = await renderHook(() => useReceiptPick('too big', onPicked));
  return { result, onPicked };
};

beforeEach(() => jest.clearAllMocks());

test('the picked file is handed on; the picker knows the limit', async () => {
  picker.mockResolvedValue(photo(RECEIPT_MAX_BYTES));
  const { result, onPicked } = await shown();
  await act(async () => result.current.pick('library'));
  expect(onPicked).toHaveBeenCalledWith(photo(RECEIPT_MAX_BYTES));
  expect(picker).toHaveBeenCalledWith(
    'library',
    expect.objectContaining({ maxBytes: RECEIPT_MAX_BYTES }),
  );
  expect(result.current.error).toBeUndefined();
});

test('a photo over the limit is refused with the caller’s words', async () => {
  picker.mockResolvedValue(photo(RECEIPT_MAX_BYTES + 1));
  const { result, onPicked } = await shown();
  await act(async () => result.current.pick('camera'));
  expect(result.current.error).toBe('too big');
  expect(onPicked).not.toHaveBeenCalled();
});

test.each([
  ['too_large', 'too big'],
  ['not_pdf', t.payments.mobile.notPdf],
] as const)('refused by the picker (%s): says why, hands nothing on', async (problem, text) => {
  picker.mockImplementation(refuseWith(problem));
  const { result, onPicked } = await shown();
  await act(async () => result.current.pick('pdf'));
  expect(result.current.error).toBe(text);
  expect(onPicked).not.toHaveBeenCalled();
});

test('every reason a file may be refused for has words of its own', async () => {
  const { result } = await shown();
  const said = new Set<string | undefined>([undefined, t.common.error]);
  for (const problem of receiptProblemSchema.options) {
    picker.mockImplementation(refuseWith(problem));
    await act(async () => result.current.pick('pdf'));
    said.add(result.current.error);
  }
  expect(said.size).toBe(receiptProblemSchema.options.length + 2);
});

test('the words are the admins’ own, though those come after this file is loaded', async () => {
  const words = jest.replaceProperty(t.payments.mobile, 'notPdf', 'their words');
  picker.mockImplementation(refuseWith('not_pdf'));
  const { result } = await shown();
  await act(async () => result.current.pick('pdf'));
  words.restore();
  expect(result.current.error).toBe('their words');
});

test('a picker that fails says so; the next pick clears it', async () => {
  picker.mockRejectedValueOnce(new Error('native')).mockResolvedValueOnce(null);
  const { result } = await shown();
  await act(async () => result.current.pick('pdf'));
  expect(result.current.error).toBe(t.common.error);
  await act(async () => result.current.pick('pdf'));
  await waitFor(() => expect(result.current.error).toBeUndefined());
});
