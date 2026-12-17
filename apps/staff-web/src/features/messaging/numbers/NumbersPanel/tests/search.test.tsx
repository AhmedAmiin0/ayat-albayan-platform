import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { NumbersPanel } from '@/features/messaging/numbers/NumbersPanel';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: () => new Promise(() => undefined),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

describe('the numbers section in the settings search', () => {
  it('a search for the Meta settings finds it', () => {
    renderWithClient(<NumbersPanel query={t.metaApps.title} onSaved={vi.fn()} />);
    expect(screen.getByRole('tab', { name: t.metaApps.tabs.apps })).toBeTruthy();
  });

  it('an unrelated search hides it', () => {
    renderWithClient(<NumbersPanel query="zzzz-nothing" onSaved={vi.fn()} />);
    expect(screen.queryByRole('tablist')).toBeNull();
  });
});
