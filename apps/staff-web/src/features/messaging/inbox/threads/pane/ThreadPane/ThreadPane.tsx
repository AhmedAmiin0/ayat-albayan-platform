import { threadBadge } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useId, useState, type ReactNode } from 'react';
import { FormAlert, Toast, useBelowShell, t } from '@ab/web-kit';
import { teacherMeQuery } from '@/features/teaching/teacher/api';
import { templatesQuery } from '@/features/messaging/templates/api';
import { leadByPhoneQuery } from '@/features/messaging/inbox/api/api';
import { useLiveThread } from '@/features/messaging/inbox/api/thread-delta';
import { ChatActionsProvider } from '@/features/messaging/inbox/shared/ChatActionsProvider';
import { Composer } from '@/features/messaging/inbox/composer/components/Composer';
import { LeadPanel, type LeadNotice } from '@/features/messaging/inbox/lead/LeadPanel';
import { MessageLog } from '@/features/messaging/inbox/messages/components/MessageLog';
import { NewThread } from '@/features/messaging/inbox/threads/pane/NewThread';
import { PhoneChat } from '@/features/messaging/inbox/threads/pane/PhoneChat';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { readErrorText } from '@/features/messaging/inbox/threads/pane/read-error';
import { SalesChatFrame } from '@/features/sales/sales-money';
import { SalesFamilyLine } from '@/features/messaging/inbox/sales/SalesFamilyLine';
import type { InboxSearch } from '@/features/messaging/inbox/shared/search';
import { SubscribePanel } from '@/features/messaging/inbox/sales/SubscribePanel';
import { ThreadHeader } from '@/features/messaging/inbox/threads/pane/ThreadHeader';
import { ThreadHeaderPhone } from '@/features/messaging/inbox/threads/pane/ThreadHeaderPhone';
import { ThreadPaneWide } from '@/features/messaging/inbox/threads/pane/ThreadPaneWide';
import { ThreadSideSheet } from '@/features/messaging/inbox/threads/pane/ThreadSideSheet';
import { useChatAccess } from '@/features/messaging/inbox/shared/use-chat-access';
import { useWindowFocus } from '@/features/messaging/inbox/threads/pane/use-window-focus';
import { useThreadLog } from '@/features/messaging/inbox/threads/pane/anchor';
import { useReadRefresh } from '@/features/messaging/inbox/threads/pane/use-read-refresh';
import { CrmChatBar, CrmContactPanel, CrmReply } from '@/features/messaging/inbox/threads/crm';
import { useCrmPane } from '@/features/messaging/inbox/threads/crm';
import { SaveNumber } from './SaveNumber';

export interface ThreadPaneProps {
  phone: string;
  listSearch: InboxSearch;
}

/**
 * One conversation (R-LEAD-02, R-MSG-05, R-SUB-01): the log, the reply box and beside it (a sheet from the
 * header while the thread is under 48rem) the lead's panel or the family's packages; sales gets its chat actions and children line in the
 * header instead. Teacher mode: the log and the reply box only; their own chat with the academy is
 * read-only. Below 900px: a full-screen chat; the panel is a full-screen sheet opened from the header. The
 * sales actions' dialogs sit above that switch (SalesChatFrame), so crossing 900px keeps them.
 */
export function ThreadPane({ phone, listSearch }: ThreadPaneProps) {
  const headingId = useId();
  // Toasts live here because after registering the aside becomes the family's panel.
  const [notice, setNotice] = useState<LeadNotice | null>(null);
  const phoneView = useBelowShell();
  const [sheet, setSheet] = useState(false);
  const mode = useInboxMode();
  const access = useChatAccess(mode);
  const crm = useCrmPane(phone); // docs/77-crm-inbox-plan Task 6
  const detail = useLiveThread(phone);
  // The live pages, or the window around a search hit (docs/37): what the log shows.
  const chat = useThreadLog(phone, detail);
  // Back to this window: fetch now, which also re-arms the focus-gated poll (W13).
  useWindowFocus(detail.refetch, phone);
  const templates = useQuery({ ...templatesQuery, enabled: access.templates });
  const th = detail.data?.pages[0]?.thread ?? null;
  const admin = mode === 'admin';
  const teacherMode = mode === 'teacher';
  const me = useQuery({ ...teacherMeQuery, enabled: teacherMode });
  // /leads is the admin's: never asked in teacher mode (the API also nulls lead_id there).
  const isLead = admin && !!th?.lead_id && !th.guardian_id && !th.teacher_id;
  const lead = useQuery({ ...leadByPhoneQuery(phone), enabled: isLead });
  useReadRefresh(detail.isSuccess, phone);

  if (detail.isPending) return <p className="text-sm text-ink-3">{t.common.loading}</p>;
  // A failed background poll (data kept) does not blank the chat: the log shows a status line instead.
  if (detail.isError && !detail.data) return <FormAlert>{readErrorText(detail.error)}</FormAlert>;
  const first = detail.data.pages[0];
  if (!th) return <NewThread phone={phone} lessons={first?.lessons ?? []} />;
  const waiting = new Set((templates.data ?? []).filter((x) => x.status !== 'approved').map((x) => x.key));
  const context = { studentName: lead.data?.qualification.student_name ?? null, firstStudentName: first?.people.students[0]?.name ?? null, teacherName: th.teacher_name, lessons: first?.lessons ?? [] };
  // Sales keeps the children for its header line; their packages arrive nulled, so no badge (admin only).
  const people = teacherMode ? null : (first?.people ?? null);
  const family = admin && people?.guardian ? people : null;
  const panel = isLead || !!family || crm.open;
  const aside = panel && !phoneView;
  const side = (
    <>
      {isLead && <LeadPanel phone={phone} onNotice={setNotice} />}
      {family && <SubscribePanel people={family} />}
      <CrmContactPanel phone={phone} lessons={context.lessons} />
    </>
  );
  const sheetLabel = isLead ? t.inbox.leadSheet : t.inbox.subscriptionSheet;
  const sheetOpen = sheet && panel;
  const toast = notice && <Toast {...notice} onDismiss={() => setNotice(null)} />; // inside an open sheet
  const opener = panel && (
    <ThreadSideSheet compact label={sheetLabel} open={sheet} onOpenChange={setSheet}>
      {side}
      {sheetOpen && toast}
    </ThreadSideSheet>
  );
  // Until /teachers/me answers, a teacher's number counts as their own (no composer).
  const ownThread = teacherMode && !!th.teacher_id && (!me.data || me.data.id === th.teacher_id);
  const line = mode === 'sales' && people && <SalesFamilyLine phone={phone} people={people} lessons={first?.lessons ?? []} />;
  const readOnly = ownThread ? t.inbox.ownThreadReadOnly : access.send ? null : t.inbox.sendNotAllowed;
  const headerProps = { thread: th, listSearch, headingId, badge: admin && people ? threadBadge(people) : null, save: <SaveNumber thread={th} onNotice={setNotice} />, line, lists: first?.lists, callable: !readOnly };
  const log = (fill: 'shell' | 'phone') => (
    <>
      {(detail.isError || chat.problem) && (
        <p role="status" className="shrink-0 px-3 py-1 text-xs text-danger shell:px-0">
          {chat.problem ?? t.common.error}
        </p>
      )}
      <CrmChatBar phone={phone} />
      <MessageLog
        phone={phone}
        {...chat}
        waitingKeys={waiting}
        fill={fill}
        canCall={!readOnly} lessons={context.lessons}
      />
    </>
  );
  const reply = readOnly ? (
    <p className="mt-4 shrink-0 border-t border-rule pt-4 text-sm text-ink-2 max-shell:mt-0 max-shell:px-3 max-shell:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-shell:pt-3">
      {readOnly}
    </p>
  ) : (
    <CrmReply phone={phone} reply={<Composer key={phone} thread={th} context={context} />} />
  );
  const body = (actions: ReactNode) =>
    phoneView ? (
      <PhoneChat labelledBy={headingId}>
        <ThreadHeaderPhone
          {...headerProps}
          action={
            <>
              {opener}
              {actions}
            </>
          }
        />
        {log('phone')}
        {reply}
        {!sheetOpen && toast}
      </PhoneChat>
    ) : (
      <ThreadPaneWide labelledBy={headingId} header={<ThreadHeader {...headerProps} action={<>{opener && <span className="@3xl/thread:hidden">{opener}</span>}{actions}</>} />} log={log('shell')} reply={reply} aside={aside} side={side} toast={!sheetOpen && toast} />
    );
  const frame = <SalesChatFrame key={phone} thread={th} lists={first?.lists} compact={phoneView}>{body}</SalesChatFrame>;
  return <ChatActionsProvider thread={th} enabled={!readOnly && !teacherMode && !crm.preview}>{frame}</ChatActionsProvider>;
}
