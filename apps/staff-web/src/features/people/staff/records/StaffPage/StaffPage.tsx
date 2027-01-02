import { Cartouche, PageHead, QueryState, t } from '@ab/web-kit';
import { HrOff } from '@/features/people/staff/HrOff';
import { StaffActions } from './StaffActions';
import { StaffFilters } from './StaffFilters';
import type { StaffPageProps } from './StaffPage.types';
import { StaffPager } from './StaffPager';
import { StaffRows } from './StaffRows';
import { useStaffPage } from './use-staff-page';

/** Board Staff: everybody who works at the academy in one list, found by name or by filter. */
export function StaffPage(props: StaffPageProps) {
  const v = useStaffPage(props);
  if (!v.readable) return <HrOff />;
  return (
    <>
      <PageHead>
        <div
          ref={v.title}
          tabIndex={-1}
          className="-mx-1 min-w-0 max-w-full shrink-0 px-1 -outline-offset-2"
        >
          <Cartouche>{t.hr.parts.module.name}</Cartouche>
        </div>
        <StaffActions titleRef={v.title} onOpen={props.onOpen} />
      </PageHead>
      <StaffFilters search={v.search} counts={v.counts} onFilter={v.filter} />
      <QueryState query={v.page} rows={8} errorText={t.hr.list.loadError}>
        {(page) => (
          <>
            <StaffRows rows={page.items} isPart={v.isPart} onOpen={props.onOpen} />
            <StaffPager page={page} after={v.search.after ?? []} onWalk={v.walk} />
          </>
        )}
      </QueryState>
    </>
  );
}
