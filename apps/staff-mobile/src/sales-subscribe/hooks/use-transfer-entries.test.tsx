import { act, renderHook } from '@testing-library/react-native';
import { openSub, PHONE, SUB } from '@/sales-subscribe/testing/fixtures';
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
  variables: { entry },
};

/** The screen of `PHONE`, where the package is only looked at while `chat` sends for it. */
async function lookedAtWhile(chat: string) {
  const client = createTestQueryClient();
  const { result } = await renderHook(() => useTransferEntries(PHONE, { readAt: 7, open: [] }), {
    wrapper: queryWrapper(client),
  });
  await act(async () => result.current.left(SUB, 7));
  await act(async () => {
    const mutationKey = ['sales', 'payments', 'create', chat, 'theirs'];
    client.getMutationCache().build(client, { mutationKey }, onItsWay);
    await new Promise((drawn) => setTimeout(drawn, 0));
  });
  return result.current;
}

test('a package only looked at here: what another screen of the chat sends for it counts', async () => {
  const entries = await lookedAtWhile(PHONE);
  expect(entries.of(SUB)).toEqual(entry);
  expect(entries.idOf(SUB)).toBe('theirs');
});

test('what is sent from another chat is not this one’s', async () => {
  const entries = await lookedAtWhile('+966500000000');
  expect(entries.of(SUB)).toBeUndefined();
});
