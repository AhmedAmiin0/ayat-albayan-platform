import { ParamRedirect } from '@/core/nav/ParamRedirect';

/** The old path: kept so a push or a link in the wild still opens. */
export default function OldStudentsRedirect() {
  return <ParamRedirect base="/teacher/students" />;
}
