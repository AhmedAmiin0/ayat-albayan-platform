import { useState } from 'react';
import { Linking } from 'react-native';
import { t, useSmallText } from '@ab/mobile-kit';
import { useThreadFile } from '@/inbox/messages/hooks/thread-file';
import { problemText } from '@/inbox/messages/photo/MediaNote';
import { mediaProblem } from '@/inbox/messages/photo/media-problem';
import type { FileOpenerProps, FileOpenerState } from './FileOpener.types';

export function useFileOpener({ message: m, phone, kind }: FileOpenerProps) {
  const small = useSmallText();
  const fetchFile = useThreadFile(phone, m.id);
  const [state, setState] = useState<FileOpenerState>({ step: 'idle' });
  const open = async () => {
    setState({ step: 'loading' });
    try {
      const file = await fetchFile();
      setState({ step: 'idle' });
      await Linking.openURL(file.url);
    } catch (e) {
      setState({ step: 'problem', problem: mediaProblem(e) });
    }
  };
  return {
    small,
    ended: state.step === 'problem' ? problemText(state.problem, kind) : null,
    failed: state.step === 'problem',
    busy: state.step === 'loading',
    label: t.inbox.viewMedia.replace('{kind}', kind),
    open: () => void open(),
  };
}
