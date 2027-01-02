import { Note, SwitchRow, t } from '@ab/mobile-kit';
import { crmStateWord } from '@/ops/settings/CrmSectionsScreen/crm-section-words';
import type { CrmSectionRowProps } from './CrmSectionRow.types';
import { SourceChoice } from './SourceChoice';

/**
 * One section: its switch, what it does, its extra setting and its state in words. The pipeline's
 * extra setting, while it is on, is the stage source itself.
 */
export function CrmSectionRow({ state, canWrite, onToggle }: CrmSectionRowProps) {
  const words = t.crmSections.rows[state.section];
  return (
    <SwitchRow
      testID={`crm-section-${state.section}`}
      label={words.name}
      value={state.on}
      disabled={state.locked || !canWrite}
      onChange={(on) => onToggle(state.section, on)}
    >
      <Note>{words.desc}</Note>
      {state.section === 'pipeline' && state.on ? (
        <SourceChoice canWrite={canWrite} />
      ) : (
        <Note>{`${t.crmSections.colExtra}: ${words.extra}`}</Note>
      )}
      <Note>{crmStateWord(state)}</Note>
    </SwitchRow>
  );
}
