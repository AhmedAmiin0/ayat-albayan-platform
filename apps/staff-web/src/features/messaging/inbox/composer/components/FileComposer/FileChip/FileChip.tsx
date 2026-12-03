import { Icon } from '@ab/web-kit';
import { sizeText } from '@/features/people/students';
import type { FileChipProps } from './FileChip.types';
import { useFileChip } from './use-file-chip';

/** An image's thumbnail (an object URL, revoked on unmount) or the PDF's name and size. */
export function FileChip({ file }: FileChipProps) {
  const url = useFileChip(file);
  if (url) {
    return (
      <img
        src={url}
        alt={file.name}
        className="h-11 w-auto max-w-24 rounded-md border border-rule object-cover"
      />
    );
  }
  return (
    <span className="flex min-w-0 items-center gap-1.5 rounded-md border border-rule bg-sunk px-2 py-1 text-xs text-ink-2">
      <Icon name="template" className="size-5" />
      <span className="min-w-0 truncate font-semibold" dir="auto">
        {file.name}
      </span>
      <span className="shrink-0 text-ink-3">{sizeText(file.size)}</span>
    </span>
  );
}
