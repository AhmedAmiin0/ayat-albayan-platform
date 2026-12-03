import { act, renderHook, waitFor } from '@testing-library/react-native';
import { profileWrapper } from '../../tests/profile-form.testing';
import { useFormFrame } from '../use-form-frame';

test('a second submit while the first is pending sends nothing', async () => {
  const send = jest.fn(() => new Promise(() => undefined));
  const { result } = await renderHook(
    () => useFormFrame({ changesOnly: false, messages: undefined }),
    { wrapper: profileWrapper(send) },
  );
  await act(() => {
    result.current.submit();
    result.current.submit();
  });
  await waitFor(() => expect(result.current.busy).toBe(true));
  await waitFor(() => expect(send).toHaveBeenCalled());
  expect(send).toHaveBeenCalledTimes(1);
});
