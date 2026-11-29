import { Icon, Input, t } from '@ab/web-kit';
import type { UsersSearchProps } from './UsersSearch.types';
import { useUsersSearch } from './use-users-search';

/** Name / email / phone search: applies 300 ms after the last key. */
export function UsersSearch(props: UsersSearchProps) {
  const { term, setTerm } = useUsersSearch(props);
  return (
    <div role="search" className="relative w-full sm:max-w-[340px]">
      <Input
        aria-label={t.common.search}
        placeholder={t.users.searchPlaceholder}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="ps-10"
      />
      <Icon
        name="search"
        className="pointer-events-none absolute inset-y-0 start-3 my-auto text-ink-3"
      />
    </div>
  );
}
