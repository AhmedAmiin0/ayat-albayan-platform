import { loadEnv } from '@/config/env/env';
import { reportPaper } from './report-paper.work';

/** WORK_OFF=report.paper gives the reports back to ReportPdfJob, the way before work_items. */
export const timerPrints = (): boolean => loadEnv().WORK_OFF.includes(reportPaper.kind);
