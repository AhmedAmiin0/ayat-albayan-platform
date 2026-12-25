import { BadGatewayException, type HttpException } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { LivekitError } from '@/modules/teaching/classroom/livekit/livekit-api';

type ProviderError = LivekitError | AgoraError;

/** `livekit_error` whichever server refused: it is the code the clients know. */
const refused = ({ message }: ProviderError): HttpException =>
  new BadGatewayException({ code: 'livekit_error', message });

const answerTo = (e: ProviderError): HttpException =>
  e.code === 'not_found' ? notFound('participant_not_found') : refused(e);

/** What a provider refused, as our own HTTP error; anything else as it is. */
export const httpErrorOf = (e: unknown): unknown =>
  e instanceof LivekitError || e instanceof AgoraError ? answerTo(e) : e;

/** An act on one person: what its provider refuses, as our own HTTP error. */
export async function onPerson(act: Promise<unknown>): Promise<void> {
  await act.catch((e: unknown) => {
    throw httpErrorOf(e);
  });
}
