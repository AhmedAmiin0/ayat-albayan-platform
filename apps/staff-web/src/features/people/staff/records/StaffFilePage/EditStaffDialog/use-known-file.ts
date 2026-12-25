import type { StaffFile } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { staffFile } from '@/features/people/staff/api';
import { theirChanges } from './edit-staff.helpers';
import type { Theirs } from './EditStaffDialog.types';

/** The file as an open form knows it, and what somebody else changed since. */
export function useKnownFile(person: StaffFile) {
  const client = useQueryClient();
  const [known, setKnown] = useState(person);
  const [theirs, setTheirs] = useState<Theirs>({ fields: [] });
  /** The file as it is now, or the known one again when it cannot be read. */
  const readAgain = async (): Promise<StaffFile> => {
    const now = await client.query(staffFile(person.id)).catch(() => known);
    setTheirs(theirChanges(known, now));
    setKnown(now);
    return now;
  };
  return { known, theirs, readAgain };
}
