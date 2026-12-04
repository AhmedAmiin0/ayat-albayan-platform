import type { MessageView } from '@ab/shared';
import type { ReactNode } from 'react';
import { t } from '@ab/mobile-kit';
import { mediaKind } from '@/inbox/messages/hooks/message-text';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import { VideoTile } from '@/inbox/messages/media/VideoTile';
import { VoiceNote } from '@/inbox/messages/media/VoiceNote';
import { MediaNote } from '@/inbox/messages/photo/MediaNote';
import { photoBox } from '@/inbox/messages/photo/media-problem';
import { PdfPreview } from '@/inbox/messages/photo/PdfPreview';
import { PhotoPreview } from '@/inbox/messages/photo/PhotoPreview';
import { GifBubble } from '@/inbox/messages/media/gif/GifBubble';
import { FileOpener } from './FileOpener';
import { fileKind } from './file-kind';
import type { FileKind, FileViewArgs } from './MessageFile.types';

interface MessageFileProps {
  message: MessageView;
  phone: string;
  /** The bubble's menu, for a thumbnail that takes the long press. */
  onLongPress?: () => void;
}

const views: Record<FileKind, (a: FileViewArgs) => ReactNode> = {
  gif: (a) => <GifBubble {...a} kind={t.inbox.media.gif} />,
  voice: (a) => <VoiceNote {...a} />,
  video: (a) => <VideoTile {...a} />,
  pdf: (a) => <PdfPreview {...a} fallback={<FileOpener {...a} />} />,
  file: (a) => <FileOpener {...a} />,
};

/** HEIC opens in the phone viewer; teachers get the label only, the API refuses media (403). */
export function MessageFile({ message: m, phone, onLongPress }: MessageFileProps) {
  const teacher = useThreadMode().kind === 'teacher';
  const kind = t.inbox.media[mediaKind(m.media_mime)];
  if (teacher) return <MediaNote text={`${kind} · ${t.inbox.mediaNotAllowed}`} />;
  const box = photoBox(m.media_mime);
  const args = { message: m, phone, kind, onLongPress };
  return box ? <PhotoPreview {...args} box={box} /> : views[fileKind(m)](args);
}
