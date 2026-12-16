import { LessonLinkScreen, LinkGate } from '@/links';

/** family.ayatalbayan.com/lesson/<lessonId>. */
export default function LessonLink() {
  return (
    <LinkGate>
      <LessonLinkScreen />
    </LinkGate>
  );
}
