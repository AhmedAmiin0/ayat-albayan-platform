import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import type { ShareGrants } from '../../screen-share.types';
import { ShareAskBanner } from '../ShareAskBanner';

const P = t.classroom.phoneShare;
const SARA = { identity: 'guest-1', name: 'سارة' };

const grants = (over: Partial<ShareGrants> = {}): ShareGrants => ({
  asks: [],
  sharers: [],
  error: null,
  allow: jest.fn(),
  notNow: jest.fn(),
  revoke: jest.fn(),
  ...over,
});

test('nothing while nobody asks or shares', async () => {
  await render(<ShareAskBanner grants={grants()} />);
  expect(screen.queryByTestId('share-asks')).toBeNull();
});

test('a request by name with «سماح» and «ليس الآن»', async () => {
  const g = grants({ asks: [SARA] });
  await render(<ShareAskBanner grants={g} />);
  const asks = P.asks.replace('{name}', 'سارة');
  expect(screen.getByText(asks)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: `${P.allow}: ${asks}` }));
  await fireEvent.press(screen.getByRole('button', { name: `${P.notNow}: ${asks}` }));
  expect(g.allow).toHaveBeenCalledWith('guest-1');
  expect(g.notNow).toHaveBeenCalledWith('guest-1');
});

test('the teacher stops a family member’s share; a failed grant is said', async () => {
  const g = grants({ sharers: [SARA], error: t.classroom.error.unknown });
  await render(<ShareAskBanner grants={g} />);
  await fireEvent.press(screen.getByRole('button', { name: P.stopOf.replace('{name}', 'سارة') }));
  expect(g.revoke).toHaveBeenCalledWith('guest-1');
  expect(screen.getByText(t.classroom.error.unknown)).toBeTruthy();
});
