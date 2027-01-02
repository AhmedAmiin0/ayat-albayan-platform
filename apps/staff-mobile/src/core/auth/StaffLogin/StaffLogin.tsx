import {
  Button,
  ForgotPassword,
  LanguageRow,
  OpenInBrowser,
  PasswordSignIn,
  SignInFrame,
  t,
} from '@ab/mobile-kit';
import { TeacherCodeSignIn } from '@/core/auth/code';
import type { StaffLoginProps } from './StaffLogin.types';
import { useStaffLogin } from './use-staff-login';

/**
 * The staff sign-in: app/login.tsx, and in place of a claimed link's screen while signed out, so
 * the link opens once the gate moves; the link's web page is then offered too, for a reader who is
 * signed in there alone. Under every mode the other language by its own name (LoginStaff board);
 * the error is the §10 inline alert (docs/07).
 */
export function StaffLogin({ linkPage }: StaffLoginProps) {
  const { mode, codes, toPassword, toCode, toForgot } = useStaffLogin();
  return (
    <SignInFrame title={t.auth.loginTitle}>
      {mode === 'forgot' ? <ForgotPassword onBack={toPassword} /> : null}
      {mode === 'code' ? <TeacherCodeSignIn onBack={toPassword} /> : null}
      {mode === 'password' ? (
        <PasswordSignIn label={t.auth.email}>
          {codes ? (
            <Button variant="ghost" label={t.teacherAuth.withCode} onPress={toCode} />
          ) : null}
          <Button variant="ghost" label={t.familyAuth.forgot} onPress={toForgot} />
        </PasswordSignIn>
      ) : null}
      {linkPage ? <OpenInBrowser url={linkPage} variant="ghost" /> : null}
      <LanguageRow compact />
    </SignInFrame>
  );
}
