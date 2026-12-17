import { toWordKey } from '@ab/shared/mushaf';
import { AyahEnd } from '@ab/web-kit/classroom/room/mushaf/stage/AyahEnd';
import { PageWord } from '@ab/web-kit/classroom/room/mushaf/stage/PageWord';
import type { AyahRunProps } from './AyahRun.types';

/** One verse in the flowing text: its words, then its end mark. */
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
