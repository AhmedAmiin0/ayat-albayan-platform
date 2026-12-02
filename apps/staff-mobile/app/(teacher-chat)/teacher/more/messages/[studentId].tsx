import { ParamRedirect } from '@/core/nav/ParamRedirect';

/** The old path: kept so a push or a link in the wild still opens. */
export default function OldChatRedirect() {
  return <ParamRedirect base="/teacher/messages" param="studentId" />;
}
