import { formatPhone } from '@ab/core';
import { screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ltr, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { leadAge } from '@/inbox/shared/format';
import { PipelineAt } from '@/inbox/leads/pipeline/testing/pipeline-at';
import {
  answerDeals,
  deal,
  DEAL,
  dealBoardOf,
  dealClient,
  SERVER_NOW,
} from '@/inbox/leads/pipeline/testing/deal-test-kit';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() }, useFocusEffect: jest.fn() }));

const P = t.crm.pipeline;
const OWNER = { id: 'a1000000-0000-4000-8000-0000000000bb', name: 'مسؤول المبيعات' };
const LONG = 'ب'.repeat(60);

async function cardOf(cards = [deal(1).build()], patch = {}) {
  answerDeals(mockApi, dealBoardOf(cards, patch));
  await renderWithQuery(<PipelineAt switcher={null} />, dealClient());
  return screen.findByTestId(`deal-card-${DEAL(1)}`);
}

beforeEach(() => mockApi.reset());

test('title, contact, channel and age from the server, no owner: «؟» and «بلا مسؤول»', async () => {
  const card = await cardOf();
  const age = leadAge('2026-12-30T07:05:00.000Z', new Date(SERVER_NOW));
  expect(within(card).getByText('باقة الأخوين')).toBeTruthy();
  expect(within(card).getByText('عميل تجريبي')).toBeTruthy();
  expect(within(card).getByText(`${t.crm.inbox.channel.whatsapp} · ${age}`)).toBeTruthy();
  expect(within(card).getByLabelText(P.owner.none)).toBeTruthy();
  expect(within(card).getAllByText(P.owner.none).length).toBeGreaterThan(0);
});

test("an owner: the initial speaks the owner's name, no «بلا مسؤول» line", async () => {
  const card = await cardOf([deal(1).ownedBy(OWNER).build()]);
  expect(within(card).getByLabelText(P.owner.spoken.replace('{name}', OWNER.name))).toBeTruthy();
  expect(within(card).queryByText(P.owner.none)).toBeNull();
});

test.each([
  ['the number, left to right', deal(1).named(null), ltr(formatPhone('+966500006599'))],
  ['«عميل بلا اسم» without the number', deal(1).named(null).withPhone(null), P.card.noName],
  ['«بلا جهة اتصال» with no contact', deal(1).noContact(), P.deals.noContactName],
])('no name: %s', async (_label, built, words) => {
  const card = await cardOf([built.build()]);
  expect(within(card).getByText(words)).toBeTruthy();
});

test('nobody can assign: no initial and no «بلا مسؤول»', async () => {
  const card = await cardOf([deal(1).build()], { owners_shown: false });
  expect(within(card).queryByLabelText(P.owner.none)).toBeNull();
  expect(within(card).queryByText(P.owner.none)).toBeNull();
});

test('a 60-character title and name wrap; the 44 pt move button stays on the card', async () => {
  const card = await cardOf([deal(1).titled(LONG).named(LONG).build()]);
  const lines = within(card).getAllByText(LONG);
  lines.forEach((line) => expect(line.props.numberOfLines).toBeUndefined());
  const move = within(card).getByRole('button', {
    name: P.card.moveSpoken.replace('{name}', LONG),
  });
  const style = StyleSheet.flatten(
    typeof move.props.style === 'function'
      ? move.props.style({ pressed: false })
      : move.props.style,
  );
  expect(style.minHeight).toBeGreaterThanOrEqual(44);
});

test('without pipeline.move: no move button and no «صفقة جديدة»', async () => {
  const card = await cardOf([deal(1).build()], { can_move: false });
  expect(within(card).queryByRole('button')).toBeNull();
  expect(screen.queryByRole('button', { name: P.deals.new })).toBeNull();
});

test('a title hidden for its number reads as a hidden title, on the card and its button', async () => {
  const card = await cardOf([deal(1).titled(null).build()]);
  expect(within(card).getByText(P.deals.hiddenTitle)).toBeTruthy();
  const name = P.card.moveSpoken.replace('{name}', P.deals.hiddenTitle);
  expect(within(card).getByRole('button', { name })).toBeTruthy();
});
