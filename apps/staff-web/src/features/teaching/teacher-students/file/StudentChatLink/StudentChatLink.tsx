import { Button } from '@ab/web-kit';
import type { StudentChatLinkProps } from './StudentChatLink.types';
import { useStudentChatLink } from './use-student-chat-link';

/** The last block of the lesson part of the file (docs/72 Part 7 item 7): the way to the chat. */
export function StudentChatLink(p: StudentChatLinkProps) {
  const { headingId, open, words } = useStudentChatLink(p);
  return (
    <section aria-labelledby={headingId} className="mb-6 grid gap-2">
      <h2 id={headingId} className="font-display text-h3 font-bold">
        {words.title}
      </h2>
      <p className="text-sm text-ink-2">{words.hint}</p>
      <Button type="button" variant="secondary" className="justify-self-start" onClick={open}>
        {words.open}
      </Button>
    </section>
  );
}
