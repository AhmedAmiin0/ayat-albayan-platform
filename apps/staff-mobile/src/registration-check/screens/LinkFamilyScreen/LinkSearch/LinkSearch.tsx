import { t } from '@ab/mobile-kit';
import { SearchField } from '@/core/ui/form/SearchField';
import { Note } from '@/more';
import { CheckOutcome } from '@/registration-check/components/CheckOutcome';
import type { LinkSearchProps } from './LinkSearch.types';

export function LinkSearch({ query, search, check, onSearch, onPick }: LinkSearchProps) {
  // A name typed but not searched: for a name search only «too short» stops it (searchOf).
  const short = query.trim() !== '' && !search;
  return (
    <>
      <Note>{t.inbox.linkFamily.hint}</Note>
      <SearchField label={t.registrationCheck.query} initial={query} onSearch={onSearch} compact />
      {short ? <Note>{t.registrationCheck.error.query_too_short}</Note> : null}
      {search ? (
        <CheckOutcome
          check={check}
          by="name"
          onPick={onPick}
          pending={<Note>{t.registrationCheck.checking}</Note>}
        />
      ) : null}
    </>
  );
}
