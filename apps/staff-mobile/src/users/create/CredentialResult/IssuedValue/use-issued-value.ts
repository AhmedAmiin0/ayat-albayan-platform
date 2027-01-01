import { useState } from 'react';
import { Share } from 'react-native';
import { copyOrShare } from '@/core/lib/clipboard';

type CopyState = Awaited<ReturnType<typeof copyOrShare>> | null;

/** Holds only how the copy ended, never the password itself. */
export function useIssuedValue(value: string) {
  const [state, setState] = useState<CopyState>(null);
  const share = () => {
    setState(null);
    void Share.share({ message: value }).catch(() => undefined);
  };
  return {
    copied: state === 'copied',
    failed: state === 'failed',
    copy: () => void copyOrShare(value).then(setState),
    share,
  };
}
