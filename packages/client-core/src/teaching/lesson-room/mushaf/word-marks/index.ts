export { batchKey, marksBody, studentsOf } from './room-marks-save';
export {
  byAyah,
  marksOfStudent,
  pagesOfMarks,
  withKeptMarks,
  withoutMark,
  withText,
} from './report-marks';
export type { AyahMarks, MarkRef } from './report-marks.types';
export { useReportWordMarks, useSaveWordMarks } from './use-word-marks';
export { useRoomMarksSave } from './use-room-marks-save';
export { wordMarksKeys } from './word-marks.keys';
export { lessonWordMarksQuery, saveWordMarks } from './word-marks.query-options';
export type {
  LessonWordMarksQuery,
  ReportMarks,
  ReportMarksInput,
  SaveWordMarksInput,
  WordMarksKeys,
  MarksStudent,
  SaveMarks,
  SaveMarksInput,
} from './word-marks.types';
