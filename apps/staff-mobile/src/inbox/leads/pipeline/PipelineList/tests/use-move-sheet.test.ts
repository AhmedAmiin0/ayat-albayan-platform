import { act, renderHook } from '@testing-library/react-native';
import { useMoveSheet } from '@/inbox/leads/pipeline/PipelineList/use-move-sheet';
import { answer, cardIn } from '@/inbox/leads/pipeline/testing/pipeline-test-kit';

const card = cardIn('contacted');
const confirm = answer('lost', { kind: 'confirm', reason: 'lost' });

test('an answer that must be confirmed opens the sheet again on its card; any other closes it', async () => {
  const { result } = await renderHook(() => useMoveSheet());
  await act(async () => void result.current.answered(card, confirm));
  expect(result.current.moving).toEqual({ card, confirm });
  await act(async () => result.current.back());
  expect(result.current.moving).toEqual({ card, confirm: null });
  await act(async () => void result.current.answered(card));
  await act(async () => result.current.back());
  expect(result.current.moving).toBeNull();
});
