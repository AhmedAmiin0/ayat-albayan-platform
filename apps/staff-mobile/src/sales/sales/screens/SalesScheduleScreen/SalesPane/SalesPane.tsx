import { SALES_PANES } from './sales-panes';
import type { SalesPaneProps } from './SalesPane.types';

/** The assistant's period: the compact day she knows, the week or the month calendar. */
export function SalesPane(props: SalesPaneProps) {
  return SALES_PANES[props.s.period](props);
}
