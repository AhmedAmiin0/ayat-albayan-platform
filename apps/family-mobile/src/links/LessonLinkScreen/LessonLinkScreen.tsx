import { Redirect } from 'expo-router';
import { InvalidLinkScreen, Screen, SkeletonCard } from '@ab/mobile-kit';
import { useLessonLinkScreen } from './use-lesson-link-screen';

/** family.ayatalbayan.com/join/<id> and /lesson/<id> forward to the lesson screen of its child. */
export function LessonLinkScreen() {
  const { target, linkUrl, goHome } = useLessonLinkScreen();
  if (target.phase === 'invalid') return <InvalidLinkScreen url={linkUrl} onHome={goHome} />;
  if (target.phase === 'loading') {
    return (
      <Screen>
        <SkeletonCard />
      </Screen>
    );
  }
  return <Redirect href={target.href} />;
}
