import { FormAlert, t } from '@ab/web-kit';
import { DoorButton } from '@/features/teaching/classroom/join/DoorButton';
import type { GuestDoorProps } from './GuestDoor.types';
import { useGuestDoor } from './use-guest-door';

/** The join button of a link's page, with what the last refusal means by now. */
export function GuestDoor(props: GuestDoorProps) {
  const { alert, hint, waits } = useGuestDoor(props);
  return (
    <>
      {alert && <FormAlert>{alert}</FormAlert>}
      <DoorButton
        label={t.classroom.guest.join}
        pending={props.pending}
        waits={waits}
        hint={hint}
      />
    </>
  );
}
