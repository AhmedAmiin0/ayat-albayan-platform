import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { t } from '@ab/web-kit';
import { staffPage } from '@/features/people/staff/api';
import { askOf, NOBODY, personOf, pickerNote, pickerOptions } from './staff-picker.helpers';
import type { StaffPickerProps } from './StaffPicker.types';

export function useStaffPicker({ value, exceptId, onChange }: StaffPickerProps) {
  const [q, setQ] = useState('');
  const page = useQuery({ ...staffPage(askOf(q)), placeholderData: keepPreviousData });
  const found = { page: page.data, q, value, exceptId };
  return {
    name: useId(),
    q,
    setQ,
    options: pickerOptions(found),
    chosen: value?.id ?? NOBODY,
    pick: (id: string) => onChange(personOf(id, found)),
    note: pickerNote(found),
    error: page.isError ? t.hr.picker.loadError : null,
  };
}
