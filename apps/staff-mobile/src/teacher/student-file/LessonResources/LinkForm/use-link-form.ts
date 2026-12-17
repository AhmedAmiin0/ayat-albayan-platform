import { linkBody } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { resourceWrites } from '@/teacher/student-file/LessonResources/resources-api';
import type { LinkFormProps, LinkFormView } from './LinkForm.types';

/** A link with its title, checked as the API checks it (https only) before it is sent. */
export function useLinkForm({ lessonId, onAdded }: LinkFormProps): LinkFormView {
  const create = useMutation(resourceWrites(useQueryClient()).link);
  const [invalid, setInvalid] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const clear = () => {
    setTitle('');
    setUrl('');
    onAdded();
  };
  const submit = () => {
    const body = linkBody(title, url);
    setInvalid(!body);
    if (body) create.mutate({ lessonId, body }, { onSuccess: clear });
  };
  const failed = create.isError ? t.teacherLessonPanel.errors.failed : null;
  return {
    ...{ title, setTitle, url, setUrl, submit },
    pending: create.isPending,
    error: invalid ? t.teacherLessonPanel.resources.linkInvalid : failed,
  };
}
