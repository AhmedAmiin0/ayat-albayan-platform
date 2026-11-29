import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useBelowShell } from '@ab/web-kit';
import { teacherMeQuery } from '@/features/teaching/teacher';
import { templatesQuery } from '@/features/messaging/templates';
import { leadByPhoneQuery } from '@/features/messaging/inbox/api/api';
import { useLiveThread } from '@/features/messaging/inbox/api/thread-delta';
import type { LeadNotice } from '@/features/messaging/inbox/lead/LeadPanel';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { useChatAccess } from '@/features/messaging/inbox/shared/use-chat-access';
import { useWindowFocus } from '@/features/messaging/inbox/threads/pane/use-window-focus';
import { useThreadLog } from '@/features/messaging/inbox/threads/pane/anchor';
import { useMarkThreadRead } from '@/features/messaging/inbox/threads/pane/use-mark-thread-read';
import { firstPage, isLeadThread, leadStudent, threadChatView, threadOf } from './thread-view';
import type { ThreadPaneProps } from './ThreadPane.types';

export function useThreadPane({ phone, listSearch }: ThreadPaneProps) {
  const headingId = useId();
  // Toasts live here because after registering the aside becomes the family's panel.
  const [notice, setNotice] = useState<LeadNotice | null>(null);
  const phoneView = useBelowShell();
  const [sheet, setSheet] = useState(false);
  const mode = useInboxMode();
  const access = useChatAccess(mode);
  const detail = useLiveThread(phone);
  // The live pages, or the window around a search hit (docs/37): what the log shows.
  const chat = useThreadLog(phone, detail);
  // Back to this window: fetch now, which also re-arms the focus-gated poll (W13).
  useWindowFocus(detail.refetch, phone);
  const templates = useQuery({ ...templatesQuery, enabled: access.templates });
  const first = firstPage(detail.data);
  const th = threadOf(first);
  const me = useQuery({ ...teacherMeQuery, enabled: mode === 'teacher' });
  const lead = useQuery({ ...leadByPhoneQuery(phone), enabled: isLeadThread(mode, th) });
  useMarkThreadRead(detail.isSuccess, phone);
  const input = {
    phone,
    listSearch,
    mode,
    send: access.send,
    first,
    headingId,
    phoneView,
    chat,
    failed: detail.isError,
    templates: templates.data,
    studentName: leadStudent(lead.data),
    meId: me.data?.id,
    sheet,
    setSheet,
    notice,
    setNotice,
  };
  return { detail, view: th && threadChatView(input, th) };
}
