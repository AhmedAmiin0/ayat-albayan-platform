import { reportPageRoutes } from '@ab/shared';
import type { ReportPageKeys } from './report-page-api.types';

/** The routes' own keys: a link's page and a list row's page are cached apart. */
export const reportPageKeys: ReportPageKeys = {
  byPublicId: reportPageRoutes.byPublicId.key,
  byReportId: reportPageRoutes.byReportId.key,
};
