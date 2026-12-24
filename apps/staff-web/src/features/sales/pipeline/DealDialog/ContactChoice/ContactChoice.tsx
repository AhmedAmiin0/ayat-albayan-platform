import { NuqtaGlyph, RadioChips, SearchInput, t } from '@ab/web-kit';
import type { ContactChoiceProps } from './ContactChoice.types';
import { useContactChoice } from './use-contact-choice';

const D = t.crm.pipeline.deals;

/** Search, then one contact of the results as a radio; none found says so. */
export function ContactChoice({ value, onChange, error }: ContactChoiceProps) {
  const v = useContactChoice();
  return (
    <div className="grid min-w-0 gap-2">
      <SearchInput
        aria-label={D.contactSearch}
        placeholder={D.contactSearch}
        value={v.search}
        onChange={(e) => v.setSearch(e.target.value)}
      />
      {v.none && <p className="text-sm text-ink-3">{D.noContact}</p>}
      <RadioChips
        name={v.name}
        legend={D.contact}
        options={v.options}
        value={value === '' ? null : value}
        onChange={onChange}
        required
        invalid={error !== undefined}
      />
      {error !== undefined && (
        <p role="alert" className="flex items-center gap-1.5 text-xs text-danger">
          <NuqtaGlyph shape="struck" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
