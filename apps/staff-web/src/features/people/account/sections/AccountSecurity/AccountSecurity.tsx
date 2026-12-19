import { McpSection } from '@/features/people/account/sections/McpSection';
import { PasswordSection } from '@/features/people/account/sections/PasswordSection';
import type { SectionProps } from '@/features/people/account/sections/section-props';
import { useAccountSecurity } from './use-account-security';

export function AccountSecurity({ onDone }: Pick<SectionProps, 'onDone'>) {
  const adminId = useAccountSecurity();
  return (
    <>
      <PasswordSection onDone={onDone} />
      {adminId && <McpSection key={adminId} />}
    </>
  );
}
