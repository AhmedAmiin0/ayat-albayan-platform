import type { PaperKindRef } from './paper-kinds.schemas';

/** Whether a person may send a paper of this kind; the contract comes from the office alone. */
export const isSentByPeople = ({ key }: Pick<PaperKindRef, 'key'>): boolean => key !== 'contract';
