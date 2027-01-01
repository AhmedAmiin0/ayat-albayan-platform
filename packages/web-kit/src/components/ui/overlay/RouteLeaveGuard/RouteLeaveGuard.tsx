import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import type { RouteLeaveGuardProps } from './RouteLeaveGuard.types';
import { useRouteLeaveGuard } from './use-route-leave-guard';

/** Only a new pathname asks; a search change on the same page never does. */
export function RouteLeaveGuard(props: RouteLeaveGuardProps) {
  const { blocker, stay, leaveLook, stayLook } = useRouteLeaveGuard(props);
  const { words } = props;
  if (blocker.status !== 'blocked') return null;
  return (
    <Dialog
      compact
      title={words.title}
      glyph={{ tone: 'neutral', shape: 'hollow' }}
      description={words.body}
      onClose={blocker.reset}
      actions={
        <>
          <Button variant={stayLook} data-autofocus onClick={stay}>
            {words.stay}
          </Button>
          <Button variant={leaveLook} onClick={blocker.proceed}>
            {words.leave}
          </Button>
        </>
      }
    >
      {null}
    </Dialog>
  );
}
