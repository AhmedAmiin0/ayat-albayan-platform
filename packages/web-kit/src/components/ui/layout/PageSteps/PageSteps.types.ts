export interface PageStepsProps {
  /** 1-based current page. */
  page: number;
  pages: number;
  onPage: (page: number) => void;
}
