import { Button, FormAlert, t } from '@ab/web-kit';
import type { ConnectionActionsProps } from './ConnectionActions.types';
import { DisconnectDialog } from './DisconnectDialog';
import { useConnectionActions } from './use-connection-actions';

const s = t.googleSync.connection;

/** Disconnecting asks first. */
export function ConnectionActions(props: ConnectionActionsProps) {
  const { connect, disconnect, confirming, setConfirming, linked, canConnect, connectLabel } =
    useConnectionActions(props);
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={!canConnect} onClick={() => connect.mutate()}>
          {connectLabel}
        </Button>
        {linked && (
          <Button variant="danger-quiet" onClick={() => setConfirming(true)}>
            {s.disconnect}
          </Button>
        )}
      </div>
      {connect.isError && <FormAlert>{t.googleSync.common.saveError}</FormAlert>}
      {confirming && (
        <DisconnectDialog
          pending={disconnect.isPending}
          failed={disconnect.isError}
          onCancel={() => setConfirming(false)}
          onConfirm={() => disconnect.mutate()}
        />
      )}
    </div>
  );
}
