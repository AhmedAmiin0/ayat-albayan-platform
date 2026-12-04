import type { UserEditorProps } from '@/users/edit/UserEditor/UserEditor.types';
import type { useUserEditor } from '@/users/edit/UserEditor/use-user-editor';

export interface UserEditFormProps extends UserEditorProps {
  editor: ReturnType<typeof useUserEditor>;
}
