import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { profileWrapper } from '@ab/web-kit/lib/form/tests/profile-form.testing';
import { useFormFrame } from '@ab/web-kit/components/form/FormFrame/use-form-frame';

type Send = (body: { full_name?: string }) => Promise<unknown>;

it('sends nothing on a second submit while the first is pending', async () => {
  const send = vi.fn<Send>(() => new Promise(() => undefined));
  const { result } = renderHook(() => useFormFrame({ submitLabel: 'save' }), {
    wrapper: profileWrapper(send),
  });
  const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
  act(() => {
    result.current.submit(event);
    result.current.submit(event);
  });
  await waitFor(() => expect(result.current.busy).toBe(true));
  await waitFor(() => expect(send).toHaveBeenCalled());
  expect(send).toHaveBeenCalledTimes(1);
  expect(event.preventDefault).toHaveBeenCalledTimes(2);
});
