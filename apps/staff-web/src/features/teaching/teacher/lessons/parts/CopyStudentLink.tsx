import { useMutation } from '@tanstack/react-query';
import { Button, FormAlert, MoreMenu, t } from '@ab/web-kit';
import { CopiedLink, classroomErrorText, copyStudentLink } from '@/features/teaching/classroom';

/** Room mode only (docs/48); the result shows under the head because the menu closes on pick. */
export function CopyStudentLink({ lessonId }: { lessonId: string }) {
  const make = useMutation({ mutationFn: copyStudentLink });
  return (
    <div className="grid justify-items-end gap-1.5">
      <MoreMenu>
        <Button
          type="button"
          variant="ghost"
          disabled={make.isPending}
          onClick={() => make.mutate(lessonId)}
        >
          {make.isPending ? t.classroom.copying : t.classroom.copyLink}
        </Button>
      </MoreMenu>
      {make.data && <CopiedLink link={make.data} />}
      {make.isError && <FormAlert>{classroomErrorText(make.error)}</FormAlert>}
    </div>
  );
}
