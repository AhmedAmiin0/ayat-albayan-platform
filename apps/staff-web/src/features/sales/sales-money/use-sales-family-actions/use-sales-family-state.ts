import type { SalesStudentRef } from '@ab/shared';
import { useState } from 'react';
import { useLinkedCourse } from '@/features/sales/sales-money/course/linked-course';
import type { Choice, LeadThread, Opened } from './use-sales-family-actions.types';

/** Every dialog's state lives here so it survives the 900px layout switch. */
export function useSalesFamilyState() {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [course, setCourse] = useLinkedCourse();
  const [registering, setRegistering] = useState<LeadThread | null>(null);
  const [checking, setChecking] = useState(false);
  const [trialFor, setTrialFor] = useState<SalesStudentRef | null>(null);
  const [choosing, setChoosing] = useState<Choice | null>(null);
  const [linkingFamily, setLinkingFamily] = useState<string | null>(null);
  const [linked, setLinked] = useState<string | null>(null);
  const linkDone = (text: string) => {
    setLinkingFamily(null);
    setLinked(text);
  };
  return {
    opened,
    setOpened,
    course,
    setCourse,
    registering,
    setRegistering,
    checking,
    setChecking,
    trialFor,
    setTrialFor,
    choosing,
    setChoosing,
    linkingFamily,
    setLinkingFamily,
    linked,
    setLinked,
    linkDone,
  };
}
