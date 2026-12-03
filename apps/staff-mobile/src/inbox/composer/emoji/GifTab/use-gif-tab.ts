import type { GifItem } from '@ab/shared';
import { useState } from 'react';
import { useGifs, usePanelSend } from '@/inbox/composer/emoji/panel-api';
import type { GifTabProps } from './GifTab.types';

type Gifs = ReturnType<typeof useGifs>;

const itemsOf = (gifs: Gifs) => gifs.data?.items ?? [];

export function useGifTab({ media, onSent }: GifTabProps) {
  const [q, setQ] = useState('');
  const gifs = useGifs(q);
  const send = usePanelSend(media.phone, media.onError);
  const items = itemsOf(gifs);
  return {
    setQ,
    items,
    noKey: gifs.data?.configured === false,
    loading: gifs.isPending,
    empty: gifs.isSuccess && items.length === 0,
    failed: gifs.isError,
    pick: (gif: GifItem) => {
      media.onError(null);
      send.mutate({ kind: 'gif', gifId: gif.id });
      onSent();
    },
  };
}
