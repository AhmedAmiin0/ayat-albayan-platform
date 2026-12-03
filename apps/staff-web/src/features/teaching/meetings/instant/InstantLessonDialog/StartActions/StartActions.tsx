import { Button, t } from '@ab/web-kit';
import type { StartActionsProps } from './StartActions.types';

export function StartActions({ pending, onCancel, onStart }: StartActionsProps) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onCancel}>
        {t.common.cancel}
      </Button>
      <Button type="button" disabled={pending} onClick={onStart}>
        {pending ? t.meetings.starting : t.meetings.start}
      </Button>
    </>
  );
}
