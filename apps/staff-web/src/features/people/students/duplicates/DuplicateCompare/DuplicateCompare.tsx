import { formatPhone } from '@ab/core';
import { HighlightDiff, Ltr, t } from '@ab/web-kit';
import { nameMatch } from '@/features/people/students/duplicates/compare';
import { CompareRow } from '@/features/people/students/duplicates/CompareRow';
import { CompareHead } from './CompareHead';
import type { DuplicateCompareProps } from './DuplicateCompare.types';
import { phoneFacts, profileFacts } from './compare-facts';
import { PhoneNow } from './PhoneNow';
import { ProgramExisting } from './ProgramExisting';

/** docs/07 §6 Dialog, R-STU-03: on phones two value columns with the field as row header. */
export function DuplicateCompare({ typed, candidate, profile }: DuplicateCompareProps) {
  const phone = phoneFacts(typed, profile);
  const facts = profileFacts(typed, profile);
  return (
    <div
      role="table"
      aria-label={t.students.duplicateCandidates}
      className="grid grid-cols-2 overflow-hidden rounded-md border border-rule text-xs sm:grid-cols-[150px_minmax(0,1fr)_minmax(0,1fr)_150px] sm:text-sm"
    >
      <CompareHead code={candidate.code} />
      <CompareRow
        label={t.students.name}
        now={<HighlightDiff text={typed.name} against={candidate.name} />}
        existing={<HighlightDiff text={candidate.name} against={typed.name} />}
        match={nameMatch(typed.name, candidate.name)}
        large
      />
      <CompareRow
        label={t.students.guardianPhone}
        now={
          <PhoneNow typed={typed.guardianPhone} e164={phone.e164} normalized={phone.normalized} />
        }
        existing={<Ltr>{formatPhone(phone.existing)}</Ltr>}
        match="phone"
      />
      <CompareRow
        label={t.students.guardian}
        now={<span>{typed.guardianName}</span>}
        existing={profile && <span>{profile.guardian.name}</span>}
        match={facts.guardianMatch}
      />
      <CompareRow
        label={t.students.program}
        now={<span>{t.enums.program[typed.program]}</span>}
        existing={<ProgramExisting profile={profile} teacher={facts.teacher} />}
        match={facts.programMatch}
        last
      />
    </div>
  );
}
