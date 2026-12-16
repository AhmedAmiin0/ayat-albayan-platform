import { LessonLinkScreen, LinkGate } from '@/links';

/** family.ayatalbayan.com/join/<lessonId>: the lesson screen offers the way in. */
export default function JoinLink() {
  return (
    <LinkGate>
      <LessonLinkScreen />
    </LinkGate>
  );
}
