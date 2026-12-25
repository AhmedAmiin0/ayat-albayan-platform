import { act, renderHook } from '@testing-library/react-native';
import { familyOf, KID2, kid, openSub, PHONE, SUB } from '@/sales-subscribe/testing/fixtures';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import { useTransferEntries } from './use-transfer-entries';

jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));

const entry = { sub: openSub(), draft: draftFor(openSub()), clientRequestId: 'theirs' };
const onItsWay = {
  context: undefined,
  data: undefined,
  error: null,
  failureCount: 0,
  failureReason: null,
  isPaused: false,
  status: 'pending' as const,
  submittedAt: 0,
  variables: { entry, phone: '' },
};

/** The screen of `PHONE`, where a package is only looked at while `chat` sends for its child. */
async function lookedAtWhile(chat: string, child = kid()) {
  const client = createTestQueryClient();
  const family = { phone: PHONE, data: familyOf(child), dataUpdatedAt: 7 };
  const { result } = await renderHook(() => useTransferEntries(family), {
    wrapper: queryWrapper(client),
  });
  await act(async () => result.current.left(SUB, 7));
  await act(async () => {
    const mutationKey = ['sales', 'payments', 'create', SUB];
    const variables = { ...onItsWay.variables, phone: chat };
    client.getMutationCache().build(client, { mutationKey }, { ...onItsWay, variables });
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
  return result.current;
}

test('a package only looked at here: what another screen of the chat sends for it counts', async () => {
  const entries = await lookedAtWhile(PHONE);
  expect(entries.of(SUB)).toEqual(entry);
  expect(entries.idOf(SUB)).toBe('theirs');
});

test('what the other chat of the family sends for the same child counts too', async () => {
  const entries = await lookedAtWhile('+966500000000');
  expect(entries.of(SUB)).toEqual(entry);
});

test('what is sent for a child of another family is not this one’s', async () => {
  const entries = await lookedAtWhile('+966500000000', kid({ id: KID2 }));
  expect(entries.of(SUB)).toBeUndefined();
});

test('sent from this chat for a child it no longer lists: it still counts', async () => {
  const entries = await lookedAtWhile(PHONE, kid({ id: KID2 }));
  expect(entries.of(SUB)).toEqual(entry);
});
