import { Button, FormAlert, t } from '@ab/web-kit';
import { AccountSection } from '@/features/people/account/sections/AccountSection';
import { McpToken } from './McpToken';
import { useMcpSection } from './use-mcp-section';

export function McpSection() {
  const { state, change, action, active, token, note, copy, hide } = useMcpSection();
  return (
    <AccountSection title={t.account.mcp.title}>
      <div className="grid gap-3 text-sm text-ink-2">
        <p>{t.account.mcp.description}</p>
        {state.isPending && <p role="status">{t.account.mcp.loading}</p>}
        {state.isError && <FormAlert>{t.account.mcp.loadError}</FormAlert>}
        {active && <p className="font-semibold text-ink">{active}</p>}
        {token && <McpToken token={token} copy={copy} hide={hide} />}
        <div className="flex flex-wrap items-center gap-2">
          {action && (
            <Button
              type="button"
              variant={action.variant}
              disabled={change.isPending}
              onClick={action.run}
            >
              {action.label}
            </Button>
          )}
        </div>
        {change.isError && <FormAlert>{t.account.mcp.failed}</FormAlert>}
        {note && <p role="status">{note}</p>}
      </div>
    </AccountSection>
  );
}
