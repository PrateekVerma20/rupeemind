/**
 * useTransactions — central state hook for all transaction data.
 * Uses localStorage for MVP persistence.
 * In v2: swap localStorage calls for API calls.
 */
import { useState, useCallback, useMemo } from 'react';
import { Transaction, MonthSummary, Category } from '@/types';

const STORAGE_KEY = 'rupeemind_transactions';

function generateId(): string {
  return `txn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const persist = useCallback((txns: Transaction[]) => {
    setTransactions(txns);
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(txns));
    }
  }, []);

  // Add a single transaction
  const addTransaction = useCallback((
    data: Omit<Transaction, 'id' | 'createdAt'>
  ) => {
    const txn: Transaction = {
      ...data,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    persist([...transactions, txn]);
    return txn;
  }, [transactions, persist]);

  // Add multiple (from Gmail import)
  const addTransactions = useCallback((
    data: Omit<Transaction, 'id' | 'createdAt'>[]
  ) => {
    const newTxns: Transaction[] = data.map(d => ({
      ...d,
      id: generateId(),
      createdAt: new Date().toISOString(),
    }));
    persist([...transactions, ...newTxns]);
    return newTxns;
  }, [transactions, persist]);

  // Delete a transaction
  const deleteTransaction = useCallback((id: string) => {
    persist(transactions.filter(t => t.id !== id));
  }, [transactions, persist]);

  // Get transactions for a specific month/year
  const getMonthTransactions = useCallback((
    month: number,
    year: number
  ): Transaction[] => {
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === month && d.getFullYear() === year;
    });
  }, [transactions]);

  // Compute monthly summary
  const getMonthSummary = useCallback((
    month: number,
    year: number
  ): MonthSummary => {
    const txns = getMonthTransactions(month, year);
    const expenses = txns.filter(t => t.type === 'expense');
    const income = txns.filter(t => t.type === 'income');

    const totalSpent = expenses.reduce((s, t) => s + t.amount, 0);
    const totalIncome = income.reduce((s, t) => s + t.amount, 0);
    const savingsRate = totalIncome > 0
      ? Math.round((1 - totalSpent / totalIncome) * 100)
      : 0;

    const catBreakdown: Partial<Record<Category, number>> = {};
    expenses.forEach(t => {
      catBreakdown[t.cat] = (catBreakdown[t.cat] || 0) + t.amount;
    });

    const topCategory = Object.entries(catBreakdown).sort(
      (a, b) => b[1] - a[1]
    )[0]?.[0] as Category | null;

    const subscriptionTotal = catBreakdown['subscriptions'] || 0;

    return {
      month,
      year,
      totalSpent,
      totalIncome,
      savingsRate,
      transactionCount: txns.length,
      topCategory,
      subscriptionTotal,
      categoryBreakdown: catBreakdown,
    };
  }, [getMonthTransactions]);

  // Clear all data
  const clearAll = useCallback(() => {
    persist([]);
  }, [persist]);

  // Memoized current month summary
  const now = new Date();
  const currentSummary = useMemo(
    () => getMonthSummary(now.getMonth(), now.getFullYear()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transactions]
  );

  return {
    transactions,
    addTransaction,
    addTransactions,
    deleteTransaction,
    getMonthTransactions,
    getMonthSummary,
    currentSummary,
    clearAll,
  };
}
