import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { clearDraft } from '@/features/messaging/inbox/composer/lib/draft-store';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { TextComposer } from './TextComposer';
import { sentText, uid } from '@/features/messaging/inbox/testing/sent-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('write');
  vi.unstubAllGlobals();
  clearDraft(PHONE);
});

const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });

describe('TextComposer: focus stays in the box (W2)', () => {
  it('after a successful send the box is empty and still focused, ready for the next message', async () => {
    mockApi.onWrite(() => sentText({ id: uid('m-1'), status: 'queued' }));
    renderWithClient(<TextComposer phone={PHONE} />);
    fireEvent.change(box(), { target: { value: 'السلام عليكم' } });
    fireEvent.click(screen.getByRole('button', { name: t.crm.inbox.composer.send }));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    await waitFor(() => expect(document.activeElement).toBe(box()));
    expect(box().value).toBe('');
  });

  it('on a phone width Enter is a new line; Ctrl+Enter still sends', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((media: string) => ({
        matches: media === '(max-width: 39.99rem)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );
    mockApi.onWrite(() => sentText({ id: uid('m-2'), status: 'queued' }));
    renderWithClient(<TextComposer phone={PHONE} />);
    expect(box().getAttribute('placeholder')).toBe(t.crm.inbox.composer.placeholder);
    fireEvent.change(box(), { target: { value: 'سطر' } });
    fireEvent.keyDown(box(), { key: 'Enter' });
    expect(mockApi.writes()).toHaveLength(0);
    fireEvent.keyDown(box(), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  });
});
