import { FormAlert, t } from '@ab/web-kit';
import { AccountSection } from '@/features/people/account/sections/AccountSection';
import { McpActions } from './McpActions';
import { McpToken } from './McpToken';
import { useMcpSection } from './use-mcp-section';

export function McpSection() {
  const v = useMcpSection();
  return (
    <AccountSection title={t.account.mcp.title}>
      <div className="grid gap-3 text-sm text-ink-2">
        <p>{t.account.mcp.description}</p>
        {v.state.isPending && <p role="status">{t.account.mcp.loading}</p>}
        {v.state.isError && <FormAlert>{t.account.mcp.loadError}</FormAlert>}
        {v.expired && <p role="status">{t.account.mcp.expired}</p>}
        {v.active && <p className="font-semibold text-ink">{v.active}</p>}
        {v.token && <McpToken token={v.token} copy={v.copy} hide={v.hide} />}
        <McpActions actions={v.actions} busy={v.busy} hint={v.hint} />
        {v.change.isError && <FormAlert>{t.account.mcp.failed}</FormAlert>}
        {v.note && <p role="status">{v.note}</p>}
      </div>
    </AccountSection>
  );
}
