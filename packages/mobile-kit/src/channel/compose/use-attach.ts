import {
  ChannelFileError,
  channelFileProblem,
  newClientId,
  type ChannelFileFields,
  type ChannelRef,
} from '@ab/client-core';
import { useState } from 'react';
import { useOnePick } from '../../ui';
import { useChannelMedia, type ChannelPickedFile, type ChannelRecorder } from '../media-port';
import type { ChannelFileCheck } from '../media-port.types';
import { fileErrorText } from '../send/channel-file';
import { useSendFile } from '../send/use-channel-send';
import type { ComposerReply } from './use-composer';

type Picker = (check: ChannelFileCheck) => Promise<ChannelPickedFile | null>;

/** A source the app's port offers, as a tap; absent → no tile. */
const tapOf = (picker: Picker | undefined, pick: (p: Picker) => void) =>
  picker ? () => pick(picker) : undefined;

/**
 * Photos (the gallery or the camera), PDFs and voice notes through the app's port: each picked
 * file is uploaded and sent with a client_id of its own, answering the quoted message if any. A
 * file the phone cannot read is an error on the composer, as a failed upload is.
 */
export function useAttach(ref: ChannelRef, reply: ComposerReply) {
  const port = useChannelMedia();
  const send = useSendFile(ref);
  const onePick = useOnePick();
  const [last, setLast] = useState('');
  const [pickError, setPickError] = useState<unknown>(null);
  const sendFile = (file: ChannelPickedFile) => {
    setPickError(null);
    setLast(file.mime);
    const input = { file, clientId: newClientId(), replyToId: reply.id ?? undefined };
    send.mutate(input, { onSuccess: reply.done });
  };
  const check = (file: ChannelFileFields) => {
    setLast(file.mime);
    const problem = channelFileProblem(file);
    if (problem) throw new ChannelFileError(problem);
  };
  const take = (from: Picker) => {
    setPickError(null);
    if (send.isError) send.reset();
    return from(check).then((file) => {
      if (file) sendFile(file);
    }, setPickError);
  };
  // Pickers only: a finished voice note must never be dropped because a picker is still open.
  const pick = (picker: Picker) => onePick(() => take(picker));
  const sources = {
    photo: tapOf(port.pickPhoto, pick),
    camera: tapOf(port.pickCamera, pick),
    pdf: tapOf(port.pickPdf, pick),
  };
  const problem = pickError ?? send.error;
  return {
    sources,
    any: Object.values(sources).some(Boolean),
    sendNote: (stop: ChannelRecorder['stop']) => void take(stop),
    uploading: send.isPending,
    error: problem ? fileErrorText(problem, last) : null,
  };
}
