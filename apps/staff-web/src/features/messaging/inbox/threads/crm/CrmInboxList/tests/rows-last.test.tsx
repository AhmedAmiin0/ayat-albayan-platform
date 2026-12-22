import type { Permission } from '@ab/catalog';
import type { CrmInboxRow } from '@ab/shared';
import { aConversationRow } from '@ab/shared/testing';
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ADMIN_KEYS } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { showList } from './list-setup';
import { mockApi } from './mocks';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const M = t.inbox.media;
const YOU = t.inbox.you;
const NONE = { last_preview: null, last_media_mime: null, last_template_key: null };
const TEMPLATE = t.inbox.templateLine.replace('{name}', t.templates.names.booking_confirmation);

async function previewOf(row: CrmInboxRow, role: 'admin' | 'teacher' = 'admin') {
  const keys: Permission[] = role === 'admin' ? ADMIN_KEYS : ['inbox.read'];
  showList({ api: mockApi, role, keys, rows: [row] });
  const list = await screen.findByRole('list', { name: t.crm.inbox.screen.listLabel });
  return within(within(list).getByRole('link')).getByTestId('crm-row-preview').textContent;
}
const lastOf = (last: Partial<CrmInboxRow>) =>
  aConversationRow()
    .lastMessage({ ...NONE, ...last })
    .build();

afterEach(() => mockApi.reset());

describe('the gated row says what the last message was', () => {
  it.each([
    [
      'a photo with its caption',
      { last_media_mime: 'image/jpeg', last_preview: 'الواجب' },
      `${M.image}: الواجب`,
    ],
    ['a voice note', { last_media_mime: 'audio/ogg' }, M.audio],
    ['a sticker', { last_media_mime: 'image/webp' }, M.sticker],
    ['a file', { last_media_mime: 'application/pdf' }, M.document],
    [
      'a template we sent',
      { last_direction: 'outbound', last_template_key: 'booking_confirmation' },
      `${YOU} ${TEMPLATE}`,
    ],
    ['our own text', { last_direction: 'outbound', last_preview: 'أهلًا' }, `${YOU} أهلًا`],
    ['a deleted message', { last_note: 'deleted' }, t.inbox.deletedMessage],
    ['the ad’s welcome with no text', { last_note: 'ad_welcome' }, t.inbox.adWelcome],
    [
      'our unsupported message',
      { last_note: 'unsupported', last_direction: 'outbound' },
      `${YOU} ${t.inbox.unsupportedEcho}`,
    ],
    ['Meta’s unsupported', { last_unsupported: true }, t.inbox.previewUnsupported],
    ['nothing known', {}, M.other],
  ] as const)('%s', async (_kind, last, words) => {
    expect(await previewOf(lastOf(last))).toBe(words);
  });

  it('an older server sends only the text: a caption-less file still has a line', async () => {
    expect(await previewOf(aConversationRow().previewing(null).build())).toBe(M.other);
  });

  it('a teacher’s row words it the same way', async () => {
    const row = aConversationRow().withThread('t_abcdef').named(null);
    expect(
      await previewOf(
        row.lastMessage({ ...NONE, last_media_mime: 'audio/ogg' }).build(),
        'teacher',
      ),
    ).toBe(M.audio);
  });
});
