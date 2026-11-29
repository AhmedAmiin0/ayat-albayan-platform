import { fireEvent, screen, within } from '@testing-library/react';
import type { Mock } from 'vitest';
import { t } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { PROFILE, REPLIES } from '@/features/messaging/inbox/saved-replies/lib/fixture';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer/ReplyComposer';
import { CONTEXT, OPEN } from './picker-data.fixture';

export function showPicker(apiFetch: Mock) {
  routeFetch(apiFetch, [
    ['/saved-replies', REPLIES],
    ['/me/profile', PROFILE],
  ]);
  renderWithClient(<ReplyComposer thread={thread(OPEN)} context={CONTEXT} leading={null} />);
}
export const box = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: t.inbox.composer.messageLabel });
export const type = (text: string) => fireEvent.change(box(), { target: { value: text } });
export const options = async () =>
  within(await screen.findByRole('listbox', { name: t.savedReplies.listLabel })).getAllByRole(
    'option',
  );
