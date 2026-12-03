import type { UserDetail, UserRoleOption } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  t,
  Button,
  BackButton,
  Screen,
  ScreenHeader,
  ErrorLine,
  KeyboardScroll,
} from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ActionPanel } from '@/users/panels/ActionPanel';
import { USERS_KEY, usersApi } from '@/users/shared/api';
import { editBody, editErrors, initialEditForm, recordMissing, roleLocked, type EditForm } from './edit-form';
import { userErrorText } from '@/users/shared/errors';
import { backToUsers } from '@/users/shared/nav';
import { UserActions } from '@/users/panels/UserActions';
import type { ActionMode } from '@ab/client-core';
import { UserEditFields } from './UserEditFields';
import { UserPhoto } from './UserPhoto';
import { UserSummary } from '@/users/list/UserSummary';
import type { FormErrors } from '@/users/shared/validation';

export interface UserEditorProps {
  user: UserDetail;
  options: readonly UserRoleOption[];
  canWrite: boolean;
}

/** Write actions need users.write; a stepped action takes the screen until done or cancelled. */
export function UserEditor({ user, options, canWrite }: UserEditorProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<EditForm>(() => initialEditForm(user, options));
  const [errors, setErrors] = useState<FormErrors>({});
  const [mode, setMode] = useState<ActionMode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const done = (message: string) => {
    setMode(null);
    setNotice(message);
  };
  const save = useMutation({
    mutationFn: usersApi.updateUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      done(t.users.toast.saved);
    },
  });
  const submit = () => {
    setNotice(null);
    const found = editErrors(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body = editBody(user, form, options);
    if (body) save.mutate({ id: user.id, body });
    else backToUsers();
  };
  return (
    <Screen>
      <KeyboardScroll
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ gap: 16, paddingHorizontal: 16, paddingBottom: 32 }}
      >
        <ScreenHeader
          title={t.users.detail.title}
          subtitle={user.full_name}
          leading={<BackButton onPress={backToUsers} />}
        />
        {mode ? (
          <ActionPanel mode={mode} user={user} onBack={() => setMode(null)} onDone={done} />
        ) : (
          <>
            {notice ? <Note>{notice}</Note> : null}
            <UserPhoto user={user} canWrite={canWrite} />
            <UserSummary user={user} />
            <UserEditFields
              form={form}
              onChange={setForm}
              errors={errors}
              options={options}
              readOnly={!canWrite}
              roleLocked={roleLocked(user)}
            />
            {save.error ? <ErrorLine message={userErrorText(save.error)} /> : null}
            {canWrite ? (
              <Button
                label={t.users.detail.save}
                busy={save.isPending}
                disabled={recordMissing(user, form)}
                onPress={submit}
              />
            ) : (
              <Note>{t.users.detail.readOnly}</Note>
            )}
            {canWrite ? <UserActions user={user} onMode={setMode} onDone={done} /> : null}
          </>
        )}
      </KeyboardScroll>
    </Screen>
  );
}
