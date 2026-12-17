import type { NotificationAudience } from '@ab/shared';
import type { AcademySettings } from '@ab/settings';
import { useState, type ReactNode } from 'react';
import { tabIds, Toast, t } from '@ab/web-kit';
import {
  useRuleDrafts,
  type RuleDrafts,
} from '@/features/messaging/notification-rules/rule-drafts';
import { RulesSection } from '@/features/messaging/notification-rules/RulesSection';
import type { CommunicationsTab } from '@/features/platform/settings/pages/page-search';
import {
  integrationText,
  useIntegrationDrafts,
  type IntegrationDrafts,
} from '@/features/platform/integrations';
import { NumbersTab } from './tabs/NumbersTab';
import { OverviewTab } from './overview/OverviewTab';
import { SafetyTab } from './tabs/SafetyTab';
import { SavedRepliesTab } from './tabs/SavedRepliesTab';
import { TemplatesTab } from './tabs/TemplatesTab';
import { TeacherChatTab, type TeacherChatDraft } from './tabs/TeacherChatTab';

export const COMMUNICATIONS_TABS_ID = 'communications';

interface BodyProps {
  tab: CommunicationsTab;
  audience?: NotificationAudience | undefined;
  settings: AcademySettings;
  /** The leave guard, given the names of the unsaved rows (the route passes LeaveGuard). */
  renderGuard?: ((names: readonly string[]) => ReactNode) | undefined;
}

interface TabBodyProps {
  tab: CommunicationsTab;
  audience: NotificationAudience | undefined;
  settings: AcademySettings;
  drafts: RuleDrafts;
  integrations: IntegrationDrafts;
  chat: ChatDraft;
  onNote: (message: string) => void;
}

interface ChatDraft {
  draft: TeacherChatDraft | null;
  onDraft: (draft: TeacherChatDraft | null) => void;
}

const TAB_BODY: Record<CommunicationsTab, (p: TabBodyProps) => ReactNode> = {
  overview: (p) => <OverviewTab settings={p.settings} />,
  numbers: (p) => <NumbersTab onNote={p.onNote} drafts={p.integrations} />,
  catalogue: (p) => <RulesSection onSaved={p.onNote} drafts={p.drafts} audience={p.audience} />,
  templates: () => <TemplatesTab />,
  savedReplies: () => <SavedRepliesTab />,
  safety: (p) => <SafetyTab settings={p.settings} onNote={p.onNote} drafts={p.integrations} />,
  'teacher-chat': (p) => <TeacherChatTab onNote={p.onNote} {...p.chat} />,
};

/**
 * Rule, integration and teacher chat drafts live here to outlive a tab switch
 * (docs/26b §6a 1.16, 1.19).
 */
export function CommunicationsBody({ tab, audience, settings, renderGuard }: BodyProps) {
  const [note, setNote] = useState<string | null>(null);
  const drafts = useRuleDrafts();
  const integrations = useIntegrationDrafts();
  const [chatDraft, setChatDraft] = useState<TeacherChatDraft | null>(null);
  const chat = { draft: chatDraft, onDraft: setChatDraft };
  const ids = tabIds(COMMUNICATIONS_TABS_ID, tab);
  const names = [
    ...drafts.keys.map((k) => t.notificationCatalogue.entries[k].name),
    ...integrations.keys.map((k) => integrationText(k).label),
    ...(chatDraft ? [t.settingsPages.communicationsTabs.teacherChat] : []),
  ];
  return (
    <>
      <div role="tabpanel" id={ids.panel} aria-labelledby={ids.tab} className="min-w-0">
        {TAB_BODY[tab]({ tab, audience, settings, drafts, integrations, chat, onNote: setNote })}
      </div>
      {renderGuard?.(names)}
      {note && <Toast message={note} onDismiss={() => setNote(null)} />}
    </>
  );
}
