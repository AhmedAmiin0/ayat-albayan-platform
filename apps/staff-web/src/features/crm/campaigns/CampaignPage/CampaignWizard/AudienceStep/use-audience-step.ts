import { crmSavedViewsQuery, crmTagsQuery } from '@ab/client-core';
import { AUDIENCE_GROUPS, type AudienceGroup, type BroadcastAudience } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { audienceCalls } from '@/features/crm/campaigns/api';
import type { StepProps } from '@/features/crm/campaigns/CampaignPage/CampaignWizard/CampaignWizard.types';
import { sourceOf, toggled, withSource } from './audience-draft';
import type { SourceKind } from './audience-draft.types';
import { itemsOf, pickedText, picksOf } from './audience-view';

const W = t.crm.campaigns.audience;
const NO_TICKS = { families: false, never_wrote: false };

/** The sources a person may pick; picked people stay only for a draft made from them. */
const kindsOf = (people: boolean): SourceKind[] =>
  people ? ['group', 'filter', 'view', 'people'] : ['group', 'filter', 'view'];

/** The audience step: one source, its own choices, and the two ticks. */
export function useAudienceStep({ draft, onChange }: StepProps) {
  const tags = useQuery(crmTagsQuery(audienceCalls));
  const views = useQuery(crmSavedViewsQuery(audienceCalls));
  const audience = draft.audience;
  const source = sourceOf(audience);
  const [kind, setKind] = useState<SourceKind>(source.kind);
  const include = audience?.include ?? NO_TICKS;
  const set = (next: BroadcastAudience) => onChange({ audience: next });
  return {
    rename: (name: string) => onChange({ name }),
    ...picksOf(source),
    kind,
    kinds: kindsOf(source.kind === 'people').map((value) => ({ value, label: W[value] })),
    pick: (next: SourceKind) => {
      setKind(next);
      onChange({ audience: withSource(audience, next) });
    },
    groups: AUDIENCE_GROUPS.map((value) => ({ value, label: t.crm.campaigns.groups[value] })),
    pickGroup: (group: AudienceGroup) => set({ include, source: { kind: 'group', group } }),
    tags: itemsOf(tags.data),
    toggleTag: (list: 'tags_any' | 'tags_none', id: string) => {
      if (source.kind === 'filter')
        set({ include, source: { ...source, [list]: toggled(source[list], id) } });
    },
    views: itemsOf(views.data).map((v) => ({ value: v.id, label: v.name })),
    pickView: (view_id: string) => set({ include, source: { kind: 'view', view_id } }),
    picked: pickedText(source),
    include,
    tick: (key: keyof typeof include, on: boolean) => {
      if (audience) set({ ...audience, include: { ...include, [key]: on } });
    },
  };
}
