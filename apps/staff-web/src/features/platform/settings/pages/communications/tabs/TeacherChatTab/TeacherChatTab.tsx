import { QueryState, cardClass, cn, t } from '@ab/web-kit';
import { TeacherChatForm } from './TeacherChatForm';
import type { TeacherChatTabProps } from './TeacherChatTab.types';
import { useTeacherChatTab } from './use-teacher-chat-tab';

/** The teacher ↔ family chat mode and its WhatsApp number (docs/71 Part 2). */
export function TeacherChatTab({ onNote, draft, onDraft }: TeacherChatTabProps) {
  const tab = useTeacherChatTab();
  return (
    <section aria-labelledby={tab.titleId} className={cn(cardClass, 'grid max-w-3xl gap-4 p-5')}>
      <header className="grid gap-1">
        <h3 id={tab.titleId} className="font-display text-base font-bold">
          {t.settingsPages.communicationsTabs.teacherChat}
        </h3>
        <p className="text-sm text-ink-2">{t.teacherChatAdmin.intro}</p>
      </header>
      <QueryState query={tab.view} rows={3} errorText={t.teacherChatAdmin.loadError}>
        {(view) => (
          <TeacherChatForm
            key={`${view.mode}:${view.number_id ?? ''}`}
            view={view}
            canWrite={tab.canWrite}
            readOnly={tab.readOnly}
            onNote={onNote}
            held={draft}
            onHold={onDraft}
          />
        )}
      </QueryState>
    </section>
  );
}
