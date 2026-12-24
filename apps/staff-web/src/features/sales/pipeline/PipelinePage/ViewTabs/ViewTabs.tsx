import { Tabs, t } from '@ab/web-kit';
import type { ViewTabsProps } from './ViewTabs.types';

/** The board / list tabs in the title row, for leads and deals alike. */
export function ViewTabs(props: ViewTabsProps) {
  return <Tabs label={t.crm.pipeline.views} {...props} className="mb-0" />;
}
