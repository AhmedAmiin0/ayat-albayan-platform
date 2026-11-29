import { Icon, IconButton, Input, t } from '@ab/web-kit';
import type { StudentSearchProps } from './StudentSearch.types';
import { useStudentSearch } from './use-student-search';

/** Name / phone / code search; the search icon is the submit button (R-STU-01). */
export function StudentSearch(props: StudentSearchProps) {
  const { term, setTerm, onSubmit } = useStudentSearch(props);
  return (
    <form role="search" className="relative w-full sm:max-w-[340px]" onSubmit={onSubmit}>
      <Input
        aria-label={t.common.search}
        placeholder={t.students.searchPlaceholder}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="ps-10"
      />
      <IconButton
        type="submit"
        label={t.common.search}
        className="absolute inset-y-0 start-1 my-auto"
      >
        <Icon name="search" />
      </IconButton>
    </form>
  );
}
