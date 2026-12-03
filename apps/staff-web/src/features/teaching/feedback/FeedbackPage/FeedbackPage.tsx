import { BarList, Cartouche, PageHead, QueryState, TabPanel, Tabs, t } from '@ab/web-kit';
import { FEEDBACK_TABS_ID } from './feedback-tabs';
import { FeedbackResponses } from './FeedbackResponses';
import type { FeedbackPageProps } from './FeedbackPage.types';
import { useFeedbackPage } from './use-feedback-page';

/** Every column sorts and filters on the server; one list per tab (docs/66 §1). */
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
        {props.tab === 'responses' && (
          <FeedbackResponses
            list={v.list}
            page={v.state.page}
            onPage={v.table.onPage}
            table={{ teachers: v.teacherOptions, sort: v.table.sort, filters: v.table.filters }}
          />
        )}
      </TabPanel>
    </>
  );
}
