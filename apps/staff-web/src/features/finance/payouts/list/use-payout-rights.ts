import { permissionSchema } from '@ab/catalog';
import { z } from 'zod';
import { usePermissions } from '@/features/people/auth';
import { payoutActionSchema, type PayoutAction } from './payout-action.schemas';

/** The right the server asks for each action, so a reader sees no button it would refuse. */
const RIGHT = z.record(payoutActionSchema, permissionSchema).readonly().decode({
  approve: 'payouts.approve',
  pay: 'payouts.write',
  reopen: 'payouts.write',
  unpay: 'payouts.write',
  receipt: 'payouts.read',
});

export function usePayoutRights(): (action: PayoutAction) => boolean {
  const { can } = usePermissions();
  return (action) => can(RIGHT[action]);
}
