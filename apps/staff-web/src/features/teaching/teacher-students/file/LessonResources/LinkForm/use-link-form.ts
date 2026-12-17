import { linkBody } from '@ab/client-core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { resourceWrites } from '@/features/teaching/teacher-students/file/LessonResources/resources-api';
import type { LinkFormProps, LinkFormView } from './LinkForm.types';

const r = t.teacherLessonPanel.resources;

/** A link with its title, checked as the API checks it (https only) before it is sent. */
export function useLinkForm({ lessonId, onAdded }: LinkFormProps): LinkFormView {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [invalid, setInvalid] = useState(false);
  const create = useMutation(resourceWrites(useQueryClient()).link);
  const added = () => {
    setTitle('');
    setUrl('');
    onAdded();
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const body = linkBody(title, url);
    setInvalid(body === null);
    if (body) create.mutate({ lessonId, body }, { onSuccess: added });
  };
  const failed = create.isError ? t.teacherLessonPanel.errors.failed : null;
  return {
    ...{ words: r, title, setTitle, url, setUrl, submit },
    pending: create.isPending,
    error: invalid ? r.linkInvalid : failed,
  };
}
