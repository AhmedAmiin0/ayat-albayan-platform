import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { linkError, sendJoinLink } from '@/classroom/links/link-api';
import { sentNote } from '@/classroom/links/join-text';
import type { SendLinkActionProps } from './SendLinkAction.types';

const buttonLabel = ({ student, named }: SendLinkActionProps) =>
  named
    ? `${t.classroom.sendLink} ${t.classroom.sendLinkTo.replace('{name}', student.name)}`
    : t.classroom.sendLink;

function useSendLink() {
  const [asking, setAsking] = useState(false);
  const send = useMutation({ mutationFn: sendJoinLink, onSettled: () => setAsking(false) });
  const failed = send.data?.message_status === 'failed';
  return { asking, setAsking, send, failed, sent: send.data && !failed ? send.data : null };
}

export function useSendLinkAction(props: SendLinkActionProps) {
  const { asking, setAsking, send, failed, sent } = useSendLink();
  return {
    asking,
    pending: send.isPending,
    label: buttonLabel(props),
    confirmMessage: t.mobileClassroom.sendConfirm.replace('{name}', props.student.name),
    confirm: () => send.mutate({ lessonId: props.lessonId, studentId: props.student.id }),
    cancel: () => !send.isPending && setAsking(false),
    ask: () => setAsking(true),
    sentOnce: send.isSuccess && !failed,
    done: sent ? sentNote(sent) : null,
    failed,
    error: send.isError ? linkError(send.error) : null,
  };
}
