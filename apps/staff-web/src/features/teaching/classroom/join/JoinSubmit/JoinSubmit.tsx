import { Button, t } from '@ab/web-kit';

export function JoinSubmit({ pending }: { pending: boolean }) {
  return (
    <Button type="submit" size="lg" disabled={pending}>
      {pending ? t.classroom.joining : t.classroom.guest.join}
    </Button>
  );
}
