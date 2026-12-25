import { ErrorLine, FilterPills, Note, t } from '@ab/mobile-kit';
import type { SourceChoiceProps } from './SourceChoice.types';
import { useSourceChoice } from './use-source-choice';

/** Lead statuses or custom pipelines; custom is disabled with its reason while none is usable. */
export function SourceChoice(props: SourceChoiceProps) {
  const v = useSourceChoice(props);
  return (
    <>
      <FilterPills
        role="radiogroup"
        wrap
        items={v.items}
        value={v.value}
        onChange={v.pick}
        accessibilityLabel={t.crm.pipeline.source.label}
      />
      {v.missing ? <Note>{t.crm.pipeline.errors.pipeline_missing}</Note> : null}
      {v.error === null ? null : <ErrorLine message={v.error} />}
    </>
  );
}
