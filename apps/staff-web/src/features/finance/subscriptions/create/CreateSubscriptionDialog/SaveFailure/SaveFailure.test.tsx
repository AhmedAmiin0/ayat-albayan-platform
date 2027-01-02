import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { SaveFailure } from './SaveFailure';

vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

it.each([
  ['no answer: it may be saved', new TypeError('network'), t.subscriptions.mobile.offline],
  ['an unknown failure', new ApiError(500, null), t.common.error],
])('%s', (_what, error, line) => {
  const props = { studentName: '', onStartFrom: vi.fn(), onCancelUnpaid: vi.fn() };
  render(<SaveFailure error={error} {...props} />);
  expect(screen.getByRole('alert').textContent).toBe(line);
});
