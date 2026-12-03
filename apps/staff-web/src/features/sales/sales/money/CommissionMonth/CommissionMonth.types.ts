export interface CommissionMonthProps {
  /** `YYYY-MM`, or `''` for every month. */
  value: string;
  /** The server's month now in my tz; until it loads only «every month» is offered. */
  latest: string | undefined;
  onChange: (month: string) => void;
}
