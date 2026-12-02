import { Button, t } from '@ab/web-kit';

export function SubmitRow({ pending, onSubmit }: { pending: boolean; onSubmit: () => void }) {
  return (
    <div className="flex justify-end">
      <Button type="button" size="lg" disabled={pending} onClick={onSubmit}>
        {pending ? t.trialDate.submitting : t.trialDate.submit}
      </Button>
    </div>
  );
}
