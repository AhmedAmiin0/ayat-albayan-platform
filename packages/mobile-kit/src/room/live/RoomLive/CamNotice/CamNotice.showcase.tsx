import { NoticeShowcase } from '../DeviceNotice/NoticeShowcase';
import { CamNotice } from './CamNotice';

const noop = () => undefined;
const PROBLEMS = ['denied', 'blocked'] as const;

/** Both refusals of the camera. */
export function CamNoticeShowcase() {
  return (
    <NoticeShowcase>
      {PROBLEMS.map((problem) => (
        <CamNotice
          key={problem}
          off={{ problem, said: 1 }}
          onFix={noop}
          onSettings={noop}
          onClose={noop}
        />
      ))}
    </NoticeShowcase>
  );
}
