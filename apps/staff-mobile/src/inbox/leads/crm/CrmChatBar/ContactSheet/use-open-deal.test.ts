import { act, renderHook } from '@testing-library/react-native';
import { router } from 'expo-router';
import { useOpenDeal } from './use-open-deal';

jest.mock('expo-router', () => ({ router: { dismissTo: jest.fn() } }));

const ref = (id: string) => ({ id, name: id });
const deal = { deal_id: 'd', title: null, owner: null, pipeline: ref('p'), stage: ref('s') };

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('closes the sheet first, and opens the deal once it slid away', async () => {
  const close = jest.fn();
  const { result } = await renderHook(() => useOpenDeal(close));
  await act(async () => result.current(deal));
  expect(close).toHaveBeenCalledTimes(1);
  expect(router.dismissTo).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTimeAsync(400));
  const params = { view: 'pipeline', pipeline: 'p', stage: 's', owner: 'all' };
  expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/inbox', params });
});
