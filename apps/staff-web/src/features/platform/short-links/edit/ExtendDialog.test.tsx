import { RULES, withRules } from '@ab/client-core/short-links/testing';
import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient, t } from '@ab/web-kit';
import { linkDetail } from '@/features/platform/short-links/shared/short-links.fixtures';
import { ExtendDialog } from './ExtendDialog';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => mockApi.clear());

describe('ExtendDialog', () => {
  it('starts on the default days of the server', async () => {
    const rules = { ...RULES, defaultDays: 10 };
    mockApi.onRead(
      withRules(
        () => linkDetail(),
        () => rules,
      ),
    );
    renderWithClient(<ExtendDialog link={linkDetail()} onClose={vi.fn()} onSaved={vi.fn()} />);
    const ten = await screen.findByRole('radio', { name: counted(t.shortLinks.form.days, 10) });
    expect(ten).toHaveProperty('checked', true);
  });
});
