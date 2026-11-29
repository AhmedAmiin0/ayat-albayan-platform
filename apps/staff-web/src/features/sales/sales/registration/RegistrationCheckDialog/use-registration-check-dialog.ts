import { useQuery } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import type { RegistrationCheckBy, RegistrationCheckCode } from '@ab/shared';
import { apiErrorText } from '@/features/finance/subscriptions';
import { checkRequest } from '@/features/sales/sales/registration/registration-check';
import { registrationCheckQuery } from '@/features/sales/sales/registration/registration-check-query';
import type { Asked } from './RegistrationCheckDialog.types';

const R = t.registrationCheck;

const BY_OPTIONS = [
  { value: 'phone' as const, label: R.byPhone },
  { value: 'name' as const, label: R.byName },
];

function firstAsk(phone: string | undefined): Asked {
  const r = phone ? checkRequest('phone', phone) : null;
  return r?.ok ? { by: r.by, query: r.query } : null;
}

function serverError(error: unknown): string {
  const text = apiErrorText(error, { ...R.error });
  return text === t.common.error ? R.error.generic : text;
}

const invalidText = (code: RegistrationCheckCode | null): string | undefined =>
  code ? R.error[code] : undefined;

export function useRegistrationCheckDialog(phone: string | undefined) {
  const formId = useId();
  const [by, setBy] = useState<RegistrationCheckBy>(phone ? 'phone' : 'name');
  const [value, setValue] = useState({ phone: phone ?? '', name: '' });
  const [invalid, setInvalid] = useState<RegistrationCheckCode | null>(null);
  const [asked, setAsked] = useState<Asked>(() => firstAsk(phone));
  const answer = useQuery(registrationCheckQuery(asked?.query ?? null));
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const r = checkRequest(by, value[by]);
    setInvalid(r.ok ? null : r.code);
    setAsked(r.ok ? { by: r.by, query: r.query } : null);
  };
  const pick = (next: RegistrationCheckBy) => {
    setBy(next);
    setInvalid(null);
    setAsked(null);
  };
  return {
    formId,
    text: R,
    byOptions: BY_OPTIONS,
    by,
    value,
    asked,
    answer,
    submit,
    pick,
    error: invalidText(invalid),
    failure: answer.isError ? serverError(answer.error) : null,
    onPhone: (phoneText: string) => setValue({ ...value, phone: phoneText }),
    onName: (name: string) => setValue({ ...value, name }),
  };
}
