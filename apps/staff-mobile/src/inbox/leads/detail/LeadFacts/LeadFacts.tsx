import { formatPhone } from '@ab/core';
import { leadStatusStyle } from '@ab/money';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { t, Ltr, StatusChip, AppText } from '@ab/mobile-kit';
import { leadAge } from '@/inbox/shared/format';
import type { LeadView } from '@ab/shared';
import { useLeadFacts } from './use-lead-facts';

/** Label/value card of the lead row; its qualification and follow-up sit below (qualification/). */
export function LeadFacts({ lead }: { lead: LeadView }) {
  const { valueStyle, box, rowStyle, labelStyle } = useLeadFacts();
  const facts: [string, ReactNode][] = [
    [
      t.leads.status,
      <StatusChip {...leadStatusStyle[lead.status]} label={t.enums.leadStatus[lead.status]} />,
    ],
    [t.leads.phone, <Ltr style={valueStyle}>{formatPhone(lead.phone_e164)}</Ltr>],
    [t.leads.source, <AppText style={valueStyle}>{t.enums.leadSource[lead.source]}</AppText>],
    [t.leads.age, <AppText style={valueStyle}>{leadAge(lead.created_at)}</AppText>],
  ];
  if (lead.last_inbound_at) {
    facts.push([
      t.leads.lastInboundAt,
      <AppText style={valueStyle}>{leadAge(lead.last_inbound_at)}</AppText>,
    ]);
  }
  return (
    <View style={box}>
      {facts.map(([label, value], i) => (
        <View key={label} style={rowStyle(i)}>
          <AppText style={labelStyle}>{label}</AppText>
          {value}
        </View>
      ))}
    </View>
  );
}
