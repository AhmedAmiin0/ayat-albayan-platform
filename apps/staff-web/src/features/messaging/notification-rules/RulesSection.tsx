import type { AudienceTab, NotificationAudience } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { usePermissions, t } from '@ab/web-kit';
import { settingsQuery } from '@/lib/settings/settings-api';
import { useCatalogue } from '@/features/messaging/notification-catalogue';
import { numbersQuery } from '@/features/messaging/numbers';
import { useRuleDrafts, type RuleDrafts } from './rule-drafts';
import { RulesContext } from './rules-context';
import { canManageNotifications } from './rules-api';
import { RulesHead } from './table/RulesHead';
import { RulesStateStrip } from './RulesStateStrip';
import { CatalogueBody } from './CatalogueBody';

const r = t.notificationRules;

interface RulesSectionProps {
  onSaved: (message: string) => void;
  drafts?: RuleDrafts | undefined;
  /** The starting audience tab; tabs are local after that. */
  audience?: NotificationAudience | undefined;
}

/** Editable per row with notifications.manage, read-only without it (docs/26b §3, docs/23b). */
export function RulesSection({ onSaved, drafts, audience }: RulesSectionProps) {
  const settings = useQuery(settingsQuery);
  const numbers = useQuery(numbersQuery);
  const canManage = canManageNotifications(usePermissions().permissions);
  // Refetched on settings, integrations or line-check changes; first fetch once settings load.
  const list = useCatalogue();
  const own = useRuleDrafts();
  const held = drafts ?? own;
  const [tab, setTab] = useState<AudienceTab>(audience ?? 'guardian');
  const [live, setLive] = useState('');
  const writes = { onSaved, drafts: held, announce: setLive };
  const api = { canManage, numbers: numbers.data ?? [], reach: list.data?.reach, ...writes };
  const showFirstUnsaved = () => {
    const first = list.data?.entries.find((e) => e.key === held.keys[0]);
    if (first) setTab(first.manual ? 'manual' : first.audience);
  };
  return (
    <RulesContext.Provider value={api}>
      <div className="grid min-w-0 gap-2" aria-labelledby="notification-rules-title" role="region">
        <RulesHead canManage={canManage} unsaved={held.keys.length} onUnsaved={showFirstUnsaved} />
        {settings.data && <RulesStateStrip settings={settings.data} />}
        <p className="max-w-[70ch] text-xs text-ink-2">{canManage ? r.intro : r.readOnlyHint}</p>
        <CatalogueBody list={list} tab={tab} onTab={setTab} />
        {/* One polite region, always mounted and empty until a row's save fails (docs/26b §7b). */}
        <p aria-live="polite" className="sr-only" data-testid="rules-live">
          {live}
        </p>
      </div>
    </RulesContext.Provider>
  );
}
