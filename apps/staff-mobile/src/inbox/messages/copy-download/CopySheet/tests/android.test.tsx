import { render, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { CopySheet } from '@/inbox/messages/copy-download/CopySheet/CopySheet';

// Android's sheet: jest resolves the iOS file by default.
jest.mock('@ab/mobile-kit/ui/feedback/Sheet/Sheet', () =>
  jest.requireActual('@ab/mobile-kit/ui/feedback/Sheet/Sheet.android'),
);

const REQUEST = { title: t.inbox.copy.label, text: 'السلام عليكم' };

test("Android: the message's box is the one scroll area, «إغلاق» under it", async () => {
  await render(<CopySheet request={REQUEST} onClose={jest.fn()} />);
  expect(screen.queryByTestId('copy-sheet-scroll')).toBeNull();
  const sheet = within(screen.getByTestId('copy-sheet'));
  expect(sheet.getByTestId('copy-text')).toHaveTextContent(REQUEST.text);
  expect(sheet.getByRole('button', { name: t.common.close })).toBeTruthy();
});
