import { CopiedLink } from '@ab/web-kit/classroom/flow/CopiedLink';
import { NoticeButton } from '@ab/web-kit/classroom/flow/NoticeButton';
import type { OutOfAppProps } from './OutOfApp.types';
import { useOutOfApp } from './use-out-of-app';

/** Out of another app's browser: into Chrome on Android; elsewhere with the link, to paste it. */
export function OutOfApp({ onLeave }: OutOfAppProps) {
  const { copied, way } = useOutOfApp({ onLeave });
  return (
    <>
      <NoticeButton onClick={way.go}>{way.label}</NoticeButton>
      <CopiedLink {...copied} />
    </>
  );
}
