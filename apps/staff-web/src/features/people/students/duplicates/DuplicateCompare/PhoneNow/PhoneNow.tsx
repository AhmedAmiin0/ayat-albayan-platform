import { formatPhone } from '@ab/core';
import { Ltr, t } from '@ab/web-kit';
import { SUB_CLASS } from '@/features/people/students/duplicates/DuplicateCompare/sub-class';
import type { PhoneNowProps } from './PhoneNow.types';

export function PhoneNow({ typed, e164, normalized }: PhoneNowProps) {
  return (
    <>
      <Ltr>{typed}</Ltr>
      {normalized && (
        <small className={SUB_CLASS}>
          {t.students.normalized} <Ltr>{formatPhone(e164)}</Ltr>
        </small>
      )}
    </>
  );
}
