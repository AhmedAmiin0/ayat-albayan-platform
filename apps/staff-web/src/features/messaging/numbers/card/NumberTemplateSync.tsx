import type { NumberView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, t, usePermissions } from '@ab/web-kit';
import { templatesQuery } from '@/features/messaging/templates/api';
import { syncNumberTemplates } from '@/features/messaging/numbers/numbers-api';
import { syncLineText } from './template-sync-text';

const s = t.numbers.templateSync;

/** Module mode reads the WABA list; legacy or crm runs its line's sync (docs/23c decision 9). */
export function NumberTemplateSync({ view }: { view: NumberView }) {
  const queryClient = useQueryClient();
  const allowed = usePermissions().can('templates.manage');
  const sync = useMutation({
    mutationFn: syncNumberTemplates,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: templatesQuery.queryKey }),
  });
  if (!allowed) return null;
  const failed = sync.isError || sync.data?.ok === false;
  const line = syncLineText(sync);
  return (
    <div className="grid justify-items-start gap-1">
      <Button
        size="sm"
        variant="secondary"
        disabled={sync.isPending}
        onClick={() => sync.mutate(view.id)}
      >
        {s.button}
      </Button>
      <p
        role="status"
        aria-live="polite"
        className={failed ? 'text-xs font-semibold text-danger' : 'text-xs text-ink-2'}
      >
        {line}
      </p>
    </div>
  );
}
