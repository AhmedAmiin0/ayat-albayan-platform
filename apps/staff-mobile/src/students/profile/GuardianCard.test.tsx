import { fireEvent, screen, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Linking, StyleSheet } from 'react-native';
import { t, palette, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery as render } from '@/test/query';
import { InChatProvider } from '@/core/nav/tree-base';
import { GuardianCard } from './GuardianCard';

const guardian = { id: 'g1', name: 'أم يوسف', phone_e164: '+966552147730' };
const styleOf = (name: string) =>
  StyleSheet.flatten(screen.getByRole('button', { name }).props.style);

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

afterEach(() => jest.restoreAllMocks());

test('«اتصال» | «واتساب» both outlined: the in-app chat at the top is the filled one', async () => {
  await render(<GuardianCard guardian={guardian} />);
  const cells = screen.getAllByTestId('button-row-cell');
  const holds = (label: string) => cells.map((cell) => within(cell).queryByText(label) !== null);
  expect(holds(t.mobile.call)).toEqual([true, false]);
  expect(holds(t.mobile.whatsapp)).toEqual([false, true]);
  expect(styleOf(t.mobile.call)).toMatchObject({
    borderWidth: 1,
    borderColor: palette.light.ruleInput,
  });
  expect(styleOf(t.mobile.whatsapp)).toMatchObject({
    borderWidth: 1,
    borderColor: palette.light.ruleInput,
  });
});

test('no chat button in the card: the student file shows it once, at its top', async () => {
  await render(<GuardianCard guardian={guardian} />);
  expect(screen.getAllByRole('button')).toHaveLength(2);
});

test('«اتصال» dials the guardian', async () => {
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  await render(<GuardianCard guardian={guardian} />);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.call }));
  expect(open).toHaveBeenCalledWith('tel:+966552147730');
});

test('«العائلة» (owner 2026-11-02): the guardian name opens the family chat in the app', async () => {
  await render(<GuardianCard guardian={guardian} />);
  await fireEvent.press(screen.getByRole('link', { name: 'أم يوسف' }));
  expect(router.push).toHaveBeenCalledWith(`/inbox/thread/${encodeURIComponent('+966552147730')}`);
});

test('above a chat the name is plain text: the chat is one «رجوع» away', async () => {
  await render(
    <InChatProvider>
      <GuardianCard guardian={guardian} />
    </InChatProvider>,
  );
  expect(screen.queryByRole('link', { name: 'أم يوسف' })).toBeNull();
  expect(screen.getByText('أم يوسف')).toBeTruthy();
});

test('without inbox.read the name is plain text', async () => {
  const client = createTestQueryClient();
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['students.read'] });
  await render(<GuardianCard guardian={guardian} />, client);
  expect(screen.queryByRole('link', { name: 'أم يوسف' })).toBeNull();
});
