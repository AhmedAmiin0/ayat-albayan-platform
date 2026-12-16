/** The staff rows of the shared link table (host + prefix) that this app opens itself. */
export const TEACHER_REPORT_LINK = 'app.ayatalbayan.com/teacher-report/';
export const TEACHER_JOIN_LINK = 'api.ayatalbayan.com/join/';

/** The https link as it was sent, for the browser when the app cannot show it. */
export const sentLink = (row: string, segment: string): string => `https://${row}${segment}`;
