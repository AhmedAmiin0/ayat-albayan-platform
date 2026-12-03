import type { ChatFileProblem } from '@ab/shared';
import { useState } from 'react';
import type { PickedFile } from './ComposerPhone.types';

interface Picked {
  phone: string;
  file: File;
}

/** The picked file belongs to the chat it was picked in; another chat starts without it. */
export function usePickedFile(phone: string): PickedFile {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [problem, setProblem] = useState<ChatFileProblem | null>(null);
  const pick = (file: File) => {
    setProblem(null);
    setPicked({ phone, file });
  };
  const file = picked?.phone === phone ? picked.file : null;
  return { file, problem, pick, setProblem, clearFile: () => setPicked(null) };
}
