import { createContext, use } from 'react';

type ReportSent = (studentId: string) => void;

const nobodyListens: ReportSent = () => undefined;

/** Given by the row of students around the forms; a form alone (one student) has no listener. */
export const ReportSentContext = createContext<ReportSent>(nobodyListens);

/** What a form calls once the server has received its student's report. */
export const useReportSent = (): ReportSent => use(ReportSentContext);
