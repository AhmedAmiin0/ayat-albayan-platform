import { Ltr, t } from '@ab/web-kit';
import { cell } from '@/features/people/students/duplicates/CompareRow';
import type { CompareHeadProps } from './CompareHead.types';

export function CompareHead({ code }: CompareHeadProps) {
  return (
    <div role="row" className="contents">
      <span role="columnheader" className={`${cell.head} max-sm:hidden`} />
      <span role="columnheader" className={cell.head}>
        {t.students.compareNow}
      </span>
      <span role="columnheader" className={`${cell.head} ${cell.existing}`}>
        <span>
          {t.students.compareExisting} <Ltr className="text-ink-2">{code}</Ltr>
        </span>
      </span>
      <span role="columnheader" className={`${cell.head} max-sm:hidden`}>
        {t.students.compareResult}
      </span>
    </div>
  );
}
