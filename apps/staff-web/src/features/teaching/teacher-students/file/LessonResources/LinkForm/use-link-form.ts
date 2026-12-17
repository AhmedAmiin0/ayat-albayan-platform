import { lessonResourceCreateSchema } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { resourcesApi } from '@/features/teaching/teacher-students/file/LessonResources/resources-api';
import type { LinkFormProps, LinkFormView } from './LinkForm.types';

const r = t.teacherLessonPanel.resources;

/** A link with its title, checked as the API checks it (https only) before it is sent. */
export function useLinkForm({ lessonId, onAdded }: LinkFormProps): LinkFormView {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [invalid, setInvalid] = useState(false);
  const create = useMutation({
    mutationFn: (body: ReturnType<typeof lessonResourceCreateSchema.parse>) =>
      resourcesApi.create({ lessonId, body }),
    onSuccess: () => {
      setTitle('');
      setUrl('');
      onAdded();
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const parsed = lessonResourceCreateSchema.safeParse({ kind: 'link', title, url: url.trim() });
    setInvalid(!parsed.success);
    if (parsed.success) create.mutate(parsed.data);
  };
  const failed = create.isError ? t.teacherLessonPanel.errors.failed : null;
  return {
    words: r,
    ...{ title, setTitle, url, setUrl, submit },
    pending: create.isPending,
    error: invalid ? r.linkInvalid : failed,
  };
}
