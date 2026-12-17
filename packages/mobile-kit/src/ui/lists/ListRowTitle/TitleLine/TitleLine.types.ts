import type { ListRowTitleView } from '../ListRowTitle.types';

export interface TitleLineProps {
  title: string;
  meta?: string;
  look: Pick<ListRowTitleView, 'title' | 'meta'>;
}
