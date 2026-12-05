/** The links the family's report message carries. */
export interface ReportLinks {
  /** The shortened feedback page, else the long one, else the web address. */
  feedbackUrl: string;
  /** The feedback page's token (a URL button's {{1}}); null when no link was made. */
  feedbackToken: string | null;
  /** The web address the report and feedback pages live at. */
  origin: string;
}
