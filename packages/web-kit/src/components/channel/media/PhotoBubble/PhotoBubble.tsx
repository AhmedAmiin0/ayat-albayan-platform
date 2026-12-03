import { PhotoViewer } from '@ab/web-kit/components/channel/media/PhotoViewer';
import type { Props } from './PhotoBubble.types';
import { usePhotoBubble } from './use-photo-bubble';

/**
 * A chat photo (FamChatWebThread): 240px wide at its own ratio on the sunk tone while it loads;
 * a click opens it at full size. The caption shows under it as the bubble's text.
 */
export function PhotoBubble({ file, caption }: Props) {
  const { open, setOpen, name } = usePhotoBubble({ caption });
  return (
    <>
      <button
        type="button"
        aria-label={name}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="ab-press block w-60 max-w-full overflow-hidden rounded-md bg-sunk"
      >
        <img
          src={file.url}
          alt=""
          loading="lazy"
          className="block max-h-80 min-h-24 w-full object-cover"
        />
      </button>
      {open && <PhotoViewer url={file.url} title={name} onClose={() => setOpen(false)} />}
    </>
  );
}
