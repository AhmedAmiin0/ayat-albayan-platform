import { screen } from '@testing-library/react-native';
import { message } from '@/inbox/shared/thread-fixtures';
import { openMenu } from './menu.testing';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});

const ours = message({ id: 'out1', direction: 'outbound', status: 'delivered', body: 'hi', replyable: true });

// LTR: the same logical sides, so ours stays at the end (now the right), as the bubble does.
test('LTR: the held copy of ours at flex-end', async () => {
  await openMenu(ours);
  expect(screen.getByTestId('held-message')).toHaveStyle({ alignSelf: 'flex-end' });
});
