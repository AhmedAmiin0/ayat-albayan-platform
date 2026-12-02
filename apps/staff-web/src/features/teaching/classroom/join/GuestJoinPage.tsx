import { guestJoinSchema, type RoomJoinResult } from '@ab/schedule';
import { useMutation } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { LanguageSwitch, Cartouche, Logo, t, joinAsGuest, RecordedNotice } from '@ab/web-kit';
import { ClassroomRoom } from '@ab/web-kit/room';
import { JoinProblem } from './JoinProblem';
import type { RoomClient } from '@ab/web-kit';
import { JoinSubmit } from './JoinSubmit';
import { NameField } from './NameField';

interface Props {
  linkToken: string;
  make?: () => RoomClient;
  /** The public join call: the lesson link's by default, else an internal meeting's (/m/:token). */
  joinWith?: NamedJoin;
  /** Heading and intro; the lesson's words by default. */
  title?: string;
  intro?: string;
  /** A refused join in the page's words (a meeting's: meetingJoinProblem); else the lesson's. */
  problem?: (error: unknown) => string;
  /** The link names its student (the family app's signed link): no name step, the API uses it. */
  knownStudent?: boolean;
}

/** A join with the name typed on the page (the lesson link's, a meeting's). */
type NamedJoin = (input: { linkToken: string; name: string }) => Promise<RoomJoinResult>;
type Send = () => Promise<RoomJoinResult>;

interface SendInput {
  known: boolean;
  linkToken: string;
  name: string;
  joinWith: NamedJoin;
}

/** The call the form makes: no name when the link names its student; null = no name typed. */
function sendFor({ known, linkToken, name, joinWith }: SendInput): Send | null {
  if (known) return () => joinAsGuest({ linkToken });
  const parsed = guestJoinSchema.safeParse({ name });
  return parsed.success ? () => joinWith({ linkToken, name: parsed.data.name }) : null;
}

/** No login or app shell; the family app's link already names the student. */
export function GuestJoinPage(props: Props) {
  const known = props.knownStudent === true;
  const words = known ? t.classroom.guest.introKnown : t.classroom.guest.intro;
  const { linkToken, make, joinWith = joinAsGuest, problem } = props;
  const { title = t.classroom.guest.title, intro = words } = props;
  const [name, setName] = useState('');
  const [missing, setMissing] = useState(false);
  const join = useMutation({ mutationFn: (send: Send) => send() });

  if (join.data) {
    return <ClassroomRoom join={join.data} {...(make && { make })} onRejoin={() => join.reset()} />;
  }
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const send = sendFor({ known, linkToken, name, joinWith });
    setMissing(send === null);
    if (send) join.mutate(send);
  };
  return (
    <main className="min-h-dvh bg-page px-4 py-6 sm:py-10">
      <form onSubmit={submit} noValidate className="mx-auto grid w-full max-w-[520px] gap-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitch />
        </div>
        <Cartouche>{title}</Cartouche>
        <p className="text-body text-ink-2">{intro}</p>
        <NameField known={known} name={name} missing={missing} onName={setName} />
        {join.isError && <JoinProblem error={join.error} problem={problem} />}
        <RecordedNotice />
        <JoinSubmit pending={join.isPending} />
      </form>
    </main>
  );
}
