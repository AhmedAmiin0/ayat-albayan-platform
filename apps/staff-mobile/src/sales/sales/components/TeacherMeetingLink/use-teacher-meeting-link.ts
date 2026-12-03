import { safeHttpUrl } from '@ab/shared';
import { useState } from 'react';
import { Linking, Share } from 'react-native';
import { copyOrShare } from '@/core/lib/clipboard';
import { type, useTheme } from '@ab/mobile-kit';

export function useTeacherMeetingLink(link: string | null) {
  const { color } = useTheme();
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = safeHttpUrl(link);
  const share = (text: string) => {
    setFailed(false);
    setCopied(false);
    Share.share({ message: text }).catch(() => setFailed(true));
  };
  const copy = async (text: string) => {
    setFailed(false);
    const result = await copyOrShare(text);
    setCopied(result === 'copied');
    setFailed(result === 'failed');
  };
  return {
    url,
    failed,
    copied,
    copy: () => void copy(url ?? ''),
    share: () => share(url ?? ''),
    open: () => void Linking.openURL(url ?? '').catch(() => setFailed(true)),
    urlStyle: {
      writingDirection: 'ltr' as const,
      textAlign: 'left' as const,
      fontFamily: type.ui[500],
      fontSize: type.size.sm,
      color: color.ink,
    },
    noteStyle: { fontFamily: type.ui[500], fontSize: type.size.xs, color: color.ink2 },
  };
}
