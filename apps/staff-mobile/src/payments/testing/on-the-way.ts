import type { MockCall } from '@ab/testing/mock-call';
import { act } from '@testing-library/react-native';

type Settle = (value: unknown) => void;

/**
 * POST /payments stays on its way, as on a real network, until the test answers it: an answer in
 * the same tick would hide what the optimistic balance shows meanwhile.
 */
export function onTheWay(mockApi: MockCall) {
  const wire = new Map<'answer' | 'refuse', Settle>();
  mockApi.onWrite(
    () =>
      new Promise((answer, refuse) => {
        wire.set('answer', answer).set('refuse', refuse);
      }),
  );
  const settle = (how: 'answer' | 'refuse') => (value: unknown) =>
    act(async () => wire.get(how)?.(value));
  return { answer: settle('answer'), refuse: settle('refuse') };
}
