import type { TeacherChatView } from '@ab/shared';
import type { MockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import { Button, t } from '@ab/web-kit';
import {
  TeacherChatTab,
  type TeacherChatDraft,
} from '@/features/platform/settings/pages/communications/tabs/TeacherChatTab';

export const T = t.teacherChatAdmin;
export const SALES = 'a0000000-0000-4000-8000-000000000001';
/** A number's own name is data the admin typed, not a UI string. */
const SALES_LABEL = 'Sales line';
export const STOPPED = 'b0000000-0000-4000-8000-000000000002';
const SALES_LABEL = t.settings.sections.sales;
export const VIEW: TeacherChatView = {
  mode: 'app',
  number_id: null,
  ref_ready: true,
  numbers: [{ id: SALES, label: SALES_LABEL, purpose: 'chat' }],
};
export const SALES_OPTION = `${SALES_LABEL} · ${t.numbers.purpose.chat}`;
export const HIDE = 'hide-tab';

/** The page body's part: it holds the draft, so the tab can leave and come back. */
function Harness({ onNote }: { onNote: (message: string) => void }) {
  const [draft, setDraft] = useState<TeacherChatDraft | null>(null);
  const [open, setOpen] = useState(true);
  return (
    <>
      <Button onClick={() => setOpen((o) => !o)}>{HIDE}</Button>
      <output data-testid="held">{draft?.mode ?? ''}</output>
      {open && <TeacherChatTab onNote={onNote} draft={draft} onDraft={setDraft} />}
    </>
  );
}

interface Show {
  api: MockCall;
  view: TeacherChatView;
  permissions?: string[];
}

export function showTab({ api, view, permissions = ['settings.read', 'settings.write'] }: Show) {
  api.answer('GET', '/auth/me', { id: 'u1', email: null, role: 'admin', permissions });
  api.answer('GET', '/admin/teacher-chat', view);
  const onNote = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Harness onNote={onNote} />
    </QueryClientProvider>,
  );
  return onNote;
}
