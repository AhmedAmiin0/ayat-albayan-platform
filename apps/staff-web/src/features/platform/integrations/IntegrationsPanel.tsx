import type { IntegrationGroup } from '@ab/catalog';
import { useQuery } from '@tanstack/react-query';
import { Section } from '@/components/settings/Section';
import { QueryState, t } from '@ab/web-kit';
import { integrationsQuery } from './integrations-api';
import { integrationsMatch } from './integrations-form';
import { INTEGRATIONS_SECTION } from './integrations-section';
import { IntegrationsForm } from './IntegrationsForm';
import { groupsMatch } from './integration-places';
import { IntegrationDraftsContext, useIntegrationDrafts, type IntegrationDrafts } from './drafts';

const s = t.integrations;

const inGroups = <T extends { group: IntegrationGroup }>(
  items: readonly T[],
  groups: readonly IntegrationGroup[] | undefined,
): T[] => items.filter((i) => groups?.includes(i.group) ?? true);

export interface IntegrationsPanelProps {
  query: string;
  onSaved: (message: string) => void;
  /** Only these groups are shown, drafted and saved by this panel (integration-places.ts); all when absent. */
  groups?: readonly IntegrationGroup[] | undefined;
  title?: string | undefined;
  /** The first line under it (default the integrations intro). */
  intro?: string | undefined;
  /** Held above a page's tabs so a tab switch keeps the edits; else the panel keeps its own. */
  drafts?: IntegrationDrafts | undefined;
  /** Of `groups`, only these render while the save covers all of them (a page's open tab). */
  shown?: readonly IntegrationGroup[] | undefined;
  onReveal?: ((group: IntegrationGroup) => void) | undefined;
}

/** A saved value wins over the server's env and clearing restores it; secrets are write-only. */
export function IntegrationsPanel({
  query,
  onSaved,
  groups,
  title,
  intro,
  drafts,
  shown,
  onReveal,
}: IntegrationsPanelProps) {
  const list = useQuery(integrationsQuery);
  const own = useIntegrationDrafts();
  if (!(groups ? groupsMatch(groups)(query) : integrationsMatch(query))) return null;
  const id = groups ? `integrations-${groups.join('-')}` : INTEGRATIONS_SECTION.id;
  return (
    <Section id={id} title={title ?? INTEGRATIONS_SECTION.label}>
      <p className="text-xs text-ink-3">{intro ?? s.intro}</p>
      <p className="text-xs text-ink-3">{s.secretNote}</p>
      <IntegrationDraftsContext value={drafts ?? own}>
        <QueryState query={list} quiet errorText={s.loadError}>
          {(all) => (
            <IntegrationsForm
              items={inGroups(all, groups)}
              query={query}
              onNote={onSaved}
              shown={shown}
              onReveal={onReveal}
            />
          )}
        </QueryState>
      </IntegrationDraftsContext>
    </Section>
  );
}
