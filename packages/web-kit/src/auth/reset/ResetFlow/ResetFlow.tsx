import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Field } from '@ab/web-kit/components/ui/form/Field';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { PasswordInput } from '@ab/web-kit/auth/PasswordInput';
import { CodeStep } from '@ab/web-kit/auth/code/CodeStep';
import { RequestStep } from '@ab/web-kit/auth/code/RequestStep';
import type { ResetFlowProps } from './ResetFlow.types';
import { useResetFlow } from './use-reset-flow';

const F = t.familyAuth;

/**
 * One flow for both (docs/30 §6): identifier → code on the registered WhatsApp → new password
 * twice.
 */
export function ResetFlow({ mode, onDone }: ResetFlowProps) {
  const { fields, flow, titleId, request, save } = useResetFlow({ mode, onDone });
  const forgot = mode === 'forgot';

  return (
    <section aria-labelledby={titleId} className="grid gap-[22px]">
      <h2 id={titleId} className="font-display text-h3 font-bold text-ink">
        {forgot ? F.forgotTitle : F.firstTime}
      </h2>
      {flow.target === null ? (
        <>
          <p className="text-body text-pretty text-ink-2">{forgot ? F.forgotIntro : F.firstTimeIntro}</p>
          <RequestStep
            label={forgot ? F.identifier : F.username}
            hint={forgot ? undefined : F.studentUsernameHint}
            kind="username"
            value={fields.identifier}
            onValue={fields.setIdentifier}
            onSubmit={request}
            busy={flow.busy}
            error={flow.error}
          >
            <Button type="button" variant="ghost" size="sm" className="justify-self-start" onClick={() => onDone(false)}>
              {F.backToLogin}
            </Button>
          </RequestStep>
        </>
      ) : (
        <CodeStep
          flow={flow}
          submitLabel={F.savePassword}
          busyLabel={F.saving}
          onSubmit={save}
          backLabel={F.back}
        >
          <Field label={F.newPassword} required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={fields.password} onValue={fields.setPassword} />}
          </Field>
          <Field label={F.confirmPassword} required>
            {(p) => <PasswordInput {...p} autoComplete="new-password" value={fields.confirm} onValue={fields.setConfirm} />}
          </Field>
        </CodeStep>
      )}
    </section>
  );
}
