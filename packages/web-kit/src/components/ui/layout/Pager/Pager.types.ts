export interface PagerProps {
  /** 1-based current page. */
  page: number;
  total: number;
  pageSize: number;
  onPage: (page: number) => void;
}
