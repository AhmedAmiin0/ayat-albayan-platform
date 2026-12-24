import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { usePermissions } from '@ab/web-kit';
import {
  useLinkList,
  useLinkOwners,
  useStatusCounts,
} from '@/features/platform/short-links/api/use-short-links';
import { CreateLinkDialog } from '@/features/platform/short-links/create/CreateLinkDialog';
import {
  filterOf,
  isFiltered,
  LINK_ROUTES,
  LIST_PAGE_SIZE,
  type LinkListSearch,
} from '@/features/platform/short-links/shared/link-routes';
import type { RouteOwner as LinkSection } from '@ab/catalog';
import { ListBody } from './ListBody';
import { ListFilters } from './ListFilters';
import { ListHead } from './ListHead';
import { ListPager } from './ListPager';

export interface ShortLinksPageProps {
  section: LinkSection;
  /** Status, owner, search and page, kept in the route's search. */
  search: LinkListSearch;
  onSearch: (next: LinkListSearch) => void;
}

/** Own links, or every link with an owner column and filter for short_links.all. */
export function ShortLinksPage({ section, search, onSearch }: ShortLinksPageProps) {
  const showOwner = usePermissions().can('short_links.all');
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const list = useLinkList(filterOf(search));
  const owners = useLinkOwners(list.data, showOwner);
  const counts = useStatusCounts(filterOf({ ...search, status: undefined, page: undefined }));
  const open = (code: string) =>
    void navigate({ to: LINK_ROUTES[section].detail, params: { code } });
  return (
    <>
      <ListHead total={list.data?.total} onNew={() => setCreating(true)} />
      <div className="grid gap-5">
        <ListFilters search={search} onSearch={onSearch} counts={counts} owners={owners} />
        <ListBody
          section={section}
          showOwner={showOwner}
          list={list}
          filtered={isFiltered(search)}
          onNew={() => setCreating(true)}
          onClear={() => onSearch({})}
        />
        <ListPager
          page={search.page}
          pageSize={LIST_PAGE_SIZE}
          total={list.data?.total}
          onPage={(page) => onSearch({ ...search, page })}
        />
      </div>
      {creating && <CreateLinkDialog onClose={() => setCreating(false)} onCreated={open} />}
    </>
  );
}
