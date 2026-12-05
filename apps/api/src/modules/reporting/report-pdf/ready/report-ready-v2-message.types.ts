import type { ReportReadyMessage } from '@/modules/reporting/report-pdf/report-ready';

/**
 * One `messages` insert of report_ready_v2: the PDF as the document header, {{1}}–{{3}} as
 * report_ready, {{4}} the report page, and the two URL buttons' suffixes.
 */
export interface ReportReadyV2Message extends Omit<
  ReportReadyMessage,
  'template_key' | 'template_params'
> {
  template_key: 'report_ready_v2';
  template_params: Pick<ReportReadyMessage['template_params'], '1' | '2' | '3' | 'document'> & {
    /** The report page: `${origin}/report/${public_id}`. */
    '4': string;
    /** [the feedback page's token, the report's public_id], in the template's button order. */
    buttons: [string, string];
  };
}
