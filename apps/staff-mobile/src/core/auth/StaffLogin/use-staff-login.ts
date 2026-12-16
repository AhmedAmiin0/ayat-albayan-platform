import { useState } from 'react';
import { useStaffCodes } from '@/core/auth/code';
import type { LoginMode, StaffLoginView } from './StaffLogin.types';

export function useStaffLogin(): StaffLoginView {
  const [mode, setMode] = useState<LoginMode>('password');
  return {
    mode,
    codes: useStaffCodes(),
    toPassword: () => setMode('password'),
    toCode: () => setMode('code'),
    toForgot: () => setMode('forgot'),
  };
}
