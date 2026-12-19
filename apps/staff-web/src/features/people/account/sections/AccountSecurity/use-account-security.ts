import { useQuery } from '@tanstack/react-query';
import { meQuery, type Me } from '@ab/web-kit';
import { profileQuery } from '@/features/people/account/api';

function authorized(me: Me | null | undefined, id: string | undefined): boolean {
  return me?.role === 'admin' && me.id === id && me.permissions.includes('mcp.use');
}

export function useAccountSecurity() {
  const profile = useQuery(profileQuery).data;
  const admin = profile?.role.base === 'admin';
  const me = useQuery({ ...meQuery, enabled: admin }).data;
  return admin && authorized(me, profile.id) ? profile.id : null;
}
