import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { message, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog/MessageLog';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';

const REF = `t_${'g'.repeat(43)}`;
const ASKED = message({ id: 'asked', phone_e164: REF, body: 'متى الحلقة؟' });
const ANSWER = message({
  id: 'answer',
  phone_e164: REF,
  direction: 'outbound',
  status: 'sent',
  body: 'الخامسة',
  reply_to: {
    id: 'asked',
    direction: 'inbound',
    body: ASKED.body,
    media_mime: null,
    template_key: null,
    sender_name: null,
  },
});
const FAMILY = thread({ phone_e164: REF, display_name: null, guardian_id: 'g-1', lead_id: null });

describe('a quoted family message in teacher mode (docs/71 Part 2)', () => {
  it('names the family by its kind, never by the thread ref', () => {
    renderWithClient(
      <InboxModeContext.Provider value="teacher">
        <ChatActionsProvider thread={FAMILY} enabled={false}>
          <MessageLog
            phone={REF}
            messages={[ASKED, ANSWER]}
            hasMore={false}
            loadingOlder={false}
            onOlder={vi.fn()}
            waitingKeys={new Set<string>()}
          />
        </ChatActionsProvider>
      </InboxModeContext.Provider>,
    );
    expect(screen.getAllByText(t.inbox.kind.guardian).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toContain(REF);
    expect(document.body.textContent).not.toContain('t_g');
  });
});
