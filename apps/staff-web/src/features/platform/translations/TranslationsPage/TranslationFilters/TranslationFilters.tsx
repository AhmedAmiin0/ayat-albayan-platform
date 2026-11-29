import { Field, SearchInput, Select, t } from '@ab/web-kit';
import type { TranslationFiltersProps } from './TranslationFilters.types';

export function TranslationFilters({
  q,
  section,
  sections,
  onText,
  onSection,
}: TranslationFiltersProps) {
  return (
    <div className="mb-4 grid gap-3 sm:grid-cols-3">
      <div className="sm:col-span-2">
        <Field label={t.translations.search}>
          {(f) => <SearchInput {...f} value={q} onChange={(e) => onText(e.target.value)} />}
        </Field>
      </div>
      <Field label={t.translations.section}>
        {(f) => (
          <Select {...f} value={section} onChange={(e) => onSection(e.target.value)}>
            <option value="">{t.translations.allSections}</option>
            {sections.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
