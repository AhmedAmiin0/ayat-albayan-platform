import { toMessage } from '@/modules/reporting/report-pdf/report-pdf.mapper';
import type { ReportSource } from '@/modules/reporting/report-pdf/report-pdf-source.repo';
import type { ReportReadyV2Message } from './report-ready-v2-message.types';

export interface V2Input {
  source: ReportSource;
  pdfPath: string;
  feedbackUrl: string;
  /** The feedback button's {{1}}; null when no feedback link was made. */
  feedbackToken: string | null;
  /** The web address of the report page. */
  origin: string;
  now: Date;
  approved: ReadonlySet<string>;
}

/**
 * report_ready_v2 (migration 20261204000100) once approved: report_ready's PDF and values, the
 * report page as {{4}}, and the buttons [feedback, report]. The same dedup key as report_ready:
 * the family gets one report message per report. null when not approved or without a feedback
 * token: a URL button never goes empty, so the caller keeps the older way.
 */
export function reportReadyV2Message(input: V2Input): ReportReadyV2Message | null {
  const { source, feedbackToken } = input;
  if (!input.approved.has('report_ready_v2') || feedbackToken === null) return null;
  const pdf = toMessage(source, input, input.now);
  const params = pdf.template_params;
  const publicId = source.report.public_id;
  return {
    ...pdf,
    template_key: 'report_ready_v2',
    template_params: {
      '1': params['1'],
      '2': params['2'],
      '3': params['3'],
      '4': `${input.origin}/report/${publicId}`,
      document: params.document,
      buttons: [feedbackToken, publicId],
    },
  };
}
