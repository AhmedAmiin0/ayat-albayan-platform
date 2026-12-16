import { ErrorState, InvalidLinkScreen, Screen, SkeletonCard } from '@ab/mobile-kit';
import { useLessonLinkScreen } from './use-lesson-link-screen';

/**
 * family.ayatalbayan.com/join/<id> and /lesson/<id> open the lesson screen of its child; a read
 * that failed offers a retry, and only a real miss is called invalid.
 */
export function LessonLinkScreen() {
  const { target, linkUrl, goHome, retry } = useLessonLinkScreen();
  if (target.phase === 'invalid') return <InvalidLinkScreen url={linkUrl} onHome={goHome} />;
  return (
    <Screen>{target.phase === 'failed' ? <ErrorState onRetry={retry} /> : <SkeletonCard />}</Screen>
  );
}
