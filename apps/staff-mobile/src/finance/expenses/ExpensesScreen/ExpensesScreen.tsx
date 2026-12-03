import type { ExpenseView } from '@ab/money';
import { ScrollView } from 'react-native';
import { BackButton, Button, LazyList, Screen, ScreenHeader, t } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ExpenseForm } from '@/finance/expenses/ExpenseForm';
import { ExpenseRow } from '@/finance/expenses/ExpenseRow';
import { ExpenseTotals } from '@/finance/expenses/ExpenseTotals';
import { MonthPicker } from '@/finance/shared/MonthPicker';
import { StaleNote, StateNote } from '@/finance/shared/StateNote';
import { useExpensesScreen } from './use-expenses-screen';

export function ExpensesScreen() {
  const s = useExpensesScreen();
  if (s.adding) {
    return (
      <Screen>
        <ScreenHeader
          title={t.mobileFinance.expenses.addTitle}
          leading={<BackButton onPress={s.goBack} />}
        />
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          <ExpenseForm categories={s.cats} onDone={s.onAdded} />
        </ScrollView>
      </Screen>
    );
  }
  return (
    <Screen>
      <ScreenHeader
        title={t.mobileFinance.rows.expenses}
        leading={<BackButton onPress={s.goBack} />}
      />
      {s.saved ? <Note>{t.expenses.saved}</Note> : null}
      <MonthPicker month={s.month} onChange={s.setMonth} />
      <StaleNote isError={s.expenses.isError} hasData={!!s.expenses.data} />
      <LazyList
        data={s.rows}
        keyExtractor={(e) => e.id}
        renderItem={({ item }: { item: ExpenseView }) => (
          <ExpenseRow expense={item} categories={s.cats} />
        )}
        tabBar={false}
        ListHeaderComponent={<ExpenseTotals rows={s.rows} categories={s.cats} />}
        refreshing={s.expenses.isRefetching}
        onRefresh={s.refresh}
        ListEmptyComponent={<StateNote status={s.expenses} empty emptyTitle={t.expenses.empty} />}
      />
      <Button label={t.expenses.add} onPress={s.startAdding} />
    </Screen>
  );
}
