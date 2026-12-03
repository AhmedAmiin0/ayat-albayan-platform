import { threadBadge, type ThreadPeople, type ThreadView } from '@ab/shared';
import { useState } from 'react';
import { type FamilySummary, familySummary } from '@/inbox/subscription/subscription-summary';
import { badgeChip, subscribeAction } from '@/inbox/subscription/subscription-words';
import type { SubscriptionPanelProps } from './SubscriptionPanel.types';

type Chip = ReturnType<typeof badgeChip>;

const hasFamily = (people: ThreadPeople | undefined): people is ThreadPeople =>
  Boolean(people?.guardian ?? people?.lead);

/** Two or more children fold behind the family's chip. */
const familyOf = (chip: Chip | null, summary: FamilySummary | null) =>
  summary && chip ? { chip, summary } : null;

/** What the row shows for a family or a lead: its chip, the children and the subscribe pill. */
function panelOf(people: ThreadPeople, phone: string, thread: ThreadView | null | undefined) {
  const badge = threadBadge(people);
  const kids = people.guardian ? people.students : [];
  const chip = badge ? badgeChip(badge) : null;
  const summary = kids.length > 1 ? familySummary(kids) : null;
  return {
    action: subscribeAction({ people, phone, thread }),
    chip,
    summary,
    family: familyOf(chip, summary),
    only: kids.length === 1 ? kids[0] : undefined,
  };
}

function panelFor({ data, phone }: SubscriptionPanelProps) {
  const page = data?.pages[0];
  const people = page?.people;
  return hasFamily(people) ? panelOf(people, phone, page?.thread) : null;
}

export function useSubscriptionPanel(props: SubscriptionPanelProps) {
  const [open, setOpen] = useState(false);
  const panel = panelFor(props);
  return {
    panel,
    list: open ? (panel?.summary ?? null) : null,
    open,
    toggle: () => setOpen((v) => !v),
  };
}
