import { t } from '@ab/web-kit';
import type { ContractBlockProps } from './ContractBlock.types';

const F = t.hr.file;

interface Words {
  title: string;
  level: 2 | 3;
  edit: string;
  look: string;
}
export const WORDS: Readonly<Record<ContractBlockProps['place'], Words>> = {
  now: { title: F.tabs.contract, level: 2, edit: F.contract.edit, look: '' },
  next: {
    title: F.contract.next,
    level: 3,
    edit: F.contract.editNext,
    look: 'border-t border-rule pt-4',
  },
};
