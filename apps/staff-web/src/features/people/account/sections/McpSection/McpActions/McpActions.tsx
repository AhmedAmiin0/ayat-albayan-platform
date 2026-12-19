import { Button, ButtonRow } from '@ab/web-kit';
import type { McpActionsProps } from './McpActions.types';

export function McpActions({ actions, busy, hint }: McpActionsProps) {
  if (actions.length === 0) return null;
  return (
    <>
      {hint && <p>{hint}</p>}
      <ButtonRow className={actions.length === 1 ? 'justify-self-start' : undefined}>
        {actions.map((action) => (
          <Button
            key={action.kind}
            type="button"
            variant={action.variant}
            disabled={busy}
            onClick={action.run}
          >
            {action.label}
          </Button>
        ))}
      </ButtonRow>
    </>
  );
}
