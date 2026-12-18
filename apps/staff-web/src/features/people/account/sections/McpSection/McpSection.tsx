import { Button, FormAlert, t } from '@ab/web-kit';
import { AccountSection } from '@/features/people/account/sections/AccountSection';
import { McpToken } from './McpToken';
import { McpToken } from './McpToken';
import { useMcpSection } from './use-mcp-section';

export function McpSection() {
  const { state, change, time, token, note, copy, hide } = useMcpSection();
  const words = t.account.mcp;
  return (
    <AccountSection title={words.title}>
      <div className="grid gap-3 text-sm text-ink-2">
        <p>{words.description}</p>
        {state.isPending && <p role="status">{words.loading}</p>}
        {state.isError && <FormAlert>{words.loadError}</FormAlert>}
        {time && <p className="font-semibold text-ink">{words.active.replace('{time}', time)}</p>}
        {token && <McpToken token={token} copy={copy} hide={hide} />}
        <div className="flex flex-wrap items-center gap-2">
          {state.isError && (
            <Button type="button" onClick={() => void state.refetch()}>
              {t.account.retry}
            </Button>
          )}
          {state.isSuccess && !time && (
            <Button
              type="button"
              disabled={change.isPending}
              onClick={() => change.mutate('issue')}
            >
              {words.create}
            </Button>
          )}
          {time && (
            <Button
              type="button"
              variant="danger"
              disabled={change.isPending}
              onClick={() => change.mutate('revoke')}
            >
              {words.revoke}
            </Button>
          )}
        </div>
        {change.isError && <FormAlert>{words.failed}</FormAlert>}
        {note && <p role="status">{note}</p>}
      </div>
    </AccountSection>
  );
}
