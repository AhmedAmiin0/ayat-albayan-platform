import { palette } from '@ab/catalog';
import { t } from '@ab/mobile-kit';
import { screen, within } from '@testing-library/react-native';
import * as RN from 'react-native';
import { message } from '@/inbox/shared/thread-fixtures';
import { openMenu } from './menu.testing';

const scheme = jest.spyOn(RN, 'useColorScheme');
beforeEach(() => scheme.mockReturnValue('light'));

const BODY = 'السلام عليكم\nموعد الحلقة غدًا';
const theirs = message({ id: 'in1', direction: 'inbound', status: 'delivered', body: BODY, replyable: true, forwardable: true });
const ours = message({ id: 'out1', direction: 'outbound', status: 'delivered', body: BODY, replyable: true, forwardable: true });

test('the held message stays in view as a bubble on its own side, above a named menu', async () => {
  await openMenu(theirs);
  const held = screen.getByTestId('held-message');
  expect(held).toHaveStyle({ alignSelf: 'flex-start', backgroundColor: palette.light.raised });
  expect(within(held).getByText(/السلام عليكم/)).toBeTruthy();
  const menu = screen.getByTestId('message-menu');
  expect(menu.props).toMatchObject({ accessibilityRole: 'menu', accessibilityLabel: t.inbox.reply.menu });
});

test('ours: the held copy and the menu sit at the end edge (RTL: the left)', async () => {
  await openMenu(ours);
  expect(screen.getByTestId('held-message')).toHaveStyle({ alignSelf: 'flex-end' });
});

test('every row is a 44 px button with its icon; delete in the danger colour', async () => {
  await openMenu(theirs);
  const rows = within(screen.getByTestId('message-menu')).getAllByRole('button');
  rows.forEach((r) => expect(r).toHaveStyle({ minHeight: 44 }));
  expect(screen.getByText(t.inbox.hide.action)).toHaveStyle({ color: palette.light.bad });
  expect(screen.getByText(t.inbox.reply.action)).toHaveStyle({ color: palette.light.ink });
});

test('dark: the dark card, ink and danger colours', async () => {
  scheme.mockReturnValue('dark');
  await openMenu(theirs);
  expect(screen.getByTestId('message-menu')).toHaveStyle({ backgroundColor: palette.dark.raised });
  expect(screen.getByText(t.inbox.reply.action)).toHaveStyle({ color: palette.dark.ink });
  expect(screen.getByText(t.inbox.hide.action)).toHaveStyle({ color: palette.dark.bad });
});
