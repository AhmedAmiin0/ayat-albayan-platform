import { TabPanel, Tabs, t } from '@ab/web-kit';
import { Section } from '@/components/settings/Section';
import { MetaAppsPanel } from '@/features/messaging/numbers/meta-apps';
import { NumbersNote } from '@/features/messaging/numbers/numbers-note';
import { NUMBERS_SECTION } from '@/features/messaging/numbers/numbers-section';
import { NumbersBody } from './NumbersBody';
import { NUMBERS_TAB_OPTIONS, NUMBERS_TABS_ID } from './numbers-panel.helpers';
import type { NumbersPanelProps } from './NumbersPanel.types';
import { useNumbersPanel } from './use-numbers-panel';

/** The numbers and the Meta apps they read their settings from (docs/71 part 1), a tab each. */
export function NumbersPanel(props: NumbersPanelProps) {
  const { visible, manage, tab, onTab } = useNumbersPanel(props);
  if (!visible) return null;
  return (
    <NumbersNote.Provider value={props.onSaved}>
      <Section id={NUMBERS_SECTION.id} title={NUMBERS_SECTION.label}>
        <Tabs
          label={t.numbers.title}
          tabs={NUMBERS_TAB_OPTIONS}
          value={tab}
          onChange={onTab}
          idPrefix={NUMBERS_TABS_ID}
          className="mb-0"
        />
        <TabPanel idPrefix={NUMBERS_TABS_ID} value={tab}>
          {tab === 'numbers' ? <NumbersBody manage={manage} /> : <MetaAppsPanel manage={manage} />}
        </TabPanel>
      </Section>
    </NumbersNote.Provider>
  );
}
