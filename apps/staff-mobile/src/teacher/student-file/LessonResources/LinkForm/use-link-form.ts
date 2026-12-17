import { lessonResourceCreateSchema, type LessonResourceCreate } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { resourcesApi } from '@/teacher/student-file/LessonResources/resources-api';
import type { LinkFormProps, LinkFormView } from './LinkForm.types';

/** A link with its title, checked as the API checks it (https only) before it is sent. */
export function useLinkForm({ lessonId, onAdded }: LinkFormProps): LinkFormView {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [invalid, setInvalid] = useState(false);
  const create = useMutation({
    mutationFn: (body: LessonResourceCreate) => resourcesApi.create({ lessonId, body }),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      onAdded();
    },
  });
  const submit = () => {
    const parsed = lessonResourceCreateSchema.safeParse({ kind: 'link', title, url: url.trim() });
    setInvalid(!parsed.success);
    if (parsed.success) create.mutate(parsed.data);
  };
  const failed = create.isError ? t.teacherLessonPanel.errors.failed : null;
  return {
    ...{ title, setTitle, url, setUrl, submit },
    pending: create.isPending,
    error: invalid ? t.teacherLessonPanel.resources.linkInvalid : failed,
  };
}
