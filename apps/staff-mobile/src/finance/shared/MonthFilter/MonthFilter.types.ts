export interface MonthFilterProps {
  /** `YYYY-MM`, or '' for every month. */
  month: string;
  /** The month «one month» starts from (`YYYY-MM`); the caller decides it, ideally the server. */
  latest: string;
  onChange: (month: string) => void;
}
