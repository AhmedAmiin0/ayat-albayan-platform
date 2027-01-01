import { isOpenLesson, type LessonView } from '@ab/schedule';
import { useMutation } from '@tanstack/react-query';
import { Button, FormAlert, t, copyJoinLinkUrl, classroomErrorText } from '@ab/web-kit';
import { CopiedLink, type StudentLink } from './CopiedLink';

/** A fresh guest link, copied to the clipboard when allowed; the URL either way. */
export async function copyStudentLink(lessonId: string): Promise<StudentLink> {
  const { url } = await copyJoinLinkUrl(lessonId);
  // Clipboard blocked or missing (http, an in-app browser): the URL is shown to copy by hand.
  const copied = await Promise.resolve()
    .then(() => navigator.clipboard.writeText(url))
    .then(
      () => true,
      () => false,
    );
  return { url, copied };
}

/** A fresh guest link copied and shown, no WhatsApp needed; full width (docs/07). */
export function CopyLinkButton({ lesson }: { lesson: Pick<LessonView, 'id' | 'status'> }) {
  const make = useMutation({ mutationFn: copyStudentLink });
  if (!isOpenLesson(lesson.status)) return null;
  return (
    <div className="grid gap-1.5">
      <Button type="button" variant="secondary" disabled={make.isPending} onClick={() => make.mutate(lesson.id)}>
        {make.isPending ? t.classroom.copying : t.classroom.copyLink}
      </Button>
      {make.data && <CopiedLink link={make.data} windowNote />}
      {make.isError && <FormAlert>{classroomErrorText(make.error)}</FormAlert>}
    </div>
  );
}
