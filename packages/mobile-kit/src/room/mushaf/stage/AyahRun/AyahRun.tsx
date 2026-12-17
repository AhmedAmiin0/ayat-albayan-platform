import { toWordKey } from '@ab/shared/mushaf';
import { AyahEnd } from '../AyahEnd';
import { PageWord } from '../PageWord';
import type { AyahRunProps } from './AyahRun.types';

/** One verse inside the flowing paragraph: its words, then its end mark. */
export function AyahRun({ room, pen, ayah }: AyahRunProps) {
  return (
    <>
      {ayah.w.map((text, i) => (
        <PageWord
          key={toWordKey(ayah.s, ayah.a, i + 1)}
          room={room}
          pen={pen}
          word={toWordKey(ayah.s, ayah.a, i + 1)}
          text={text}
        />
      ))}
      <AyahEnd room={room} pen={pen} surah={ayah.s} ayah={ayah.a} />
    </>
  );
}
