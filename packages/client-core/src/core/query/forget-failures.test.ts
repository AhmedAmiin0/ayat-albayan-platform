import { expect, it, vi } from 'vitest';
import { forgetFailures } from './forget-failures';

it('resets what failed and leaves what is still on its way', () => {
  const [failed, pending] = [
    { isError: true, reset: vi.fn() },
    { isError: false, reset: vi.fn() },
  ];
  forgetFailures(failed, pending);
  expect(failed.reset).toHaveBeenCalledTimes(1);
  expect(pending.reset).not.toHaveBeenCalled();
});
