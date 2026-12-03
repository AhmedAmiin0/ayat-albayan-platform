import { ParamRedirect } from '@/core/nav/ParamRedirect';

/** The old path: kept so a push or a link in the wild still opens. */
export default function OldLessonFilesRedirect() {
  return <ParamRedirect base="/teacher/students/lesson-files" param="id" />;
}
