import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { InboxModeContext } from '@/features/messaging/inbox/shared/mode';
import { PHONE, thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { ForwardList } from './ForwardList';

const REF = `t_${'b'.repeat(43)}`;

function show(mode: 'admin' | 'teacher', th = thread({ display_name: null })) {
  render(
    <InboxModeContext.Provider value={mode}>
      <ForwardList threads={[th]} picked={new Map()} full={false} onToggle={vi.fn()} />
    </InboxModeContext.Provider>,
  );
}

describe('ForwardList names', () => {
  it('a teacher sees an unnamed chat by its kind, never its key', () => {
    show('teacher', thread({ phone_e164: REF, display_name: null, guardian_id: 'g1' }));
    expect(screen.getByText(t.inbox.kind.guardian)).toBeTruthy();
    expect(document.body.textContent).not.toContain(REF);
  });

  it('admin sees an unnamed chat by its number', () => {
    show('admin');
    expect(document.body.textContent).toContain(PHONE.slice(-4));
  });
});
