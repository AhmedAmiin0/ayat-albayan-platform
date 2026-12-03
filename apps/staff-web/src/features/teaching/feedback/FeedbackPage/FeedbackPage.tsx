import {
  BarList,
  Cartouche,
  FormAlert,
  ListSkeleton,
  PageHead,
  Pager,
  QueryState,
  TabPanel,
  Tabs,
  t,
} from '@ab/web-kit';
import { FEEDBACK_PAGE_SIZE } from '@/features/teaching/feedback/api';
import { FeedbackTable } from '@/features/teaching/feedback/FeedbackTable';
import { FEEDBACK_TABS_ID } from './feedback-tabs';
import type { FeedbackPageProps } from './FeedbackPage.types';
import { useFeedbackPage } from './use-feedback-page';

/** Every column sorts and filters on the server; the table stays when empty so filters clear. */
export function FeedbackPage(props: FeedbackPageProps) {
  const v = useFeedbackPage(props);
  return (
    <>
      <PageHead>
        <Cartouche>{t.feedback.title}</Cartouche>
      </PageHead>
      <Tabs
        label={t.feedback.tabs.label}
        tabs={v.tabs}
        value={props.tab}
        onChange={props.onTab}
        idPrefix={FEEDBACK_TABS_ID}
      />
      <TabPanel idPrefix={FEEDBACK_TABS_ID} value={props.tab}>
        {props.tab === 'teachers' && (
          <QueryState query={v.summary} rows={3}>
            {() => (
              <BarList
                label={t.feedback.averages}
                rows={v.averages}
                max={5}
                empty={t.feedback.empty}
              />
            )}
          </QueryState>
        )}
        {props.tab === 'responses' && v.list.isPending && <ListSkeleton />}
        {props.tab === 'responses' && v.list.isError && (
          <FormAlert>{t.feedback.listError}</FormAlert>
        )}
        {props.tab === 'responses' && v.list.data && (
          <>
            <FeedbackTable
              rows={v.list.data.items}
              showTeacher
              teachers={v.teacherOptions}
              sort={v.table.sort}
              filters={v.table.filters}
            />
            <Pager
              page={v.state.page}
              total={v.list.data.total}
              pageSize={FEEDBACK_PAGE_SIZE}
              onPage={v.table.onPage}
            />
          </>
        )}
      </TabPanel>
    </>
  );
}
