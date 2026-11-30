import { useState, useEffect, useCallback } from 'react';
import { cashboxService } from '../services/cashboxService';
import type {
  CashboxSummaryPublic,
  CashTransactionItemPublic,
  ExpenseCategoryPublic,
  CashSessionPublic,
} from '../types/cashbox.types';

export function useCashbox(businessId?: string) {
  const [summary, setSummary] = useState<CashboxSummaryPublic | null>(null);
  const [transactions, setTransactions] = useState<CashTransactionItemPublic[]>([]);
  const [categories, setCategories] = useState<ExpenseCategoryPublic[]>([]);
  const [sessions, setSessions] = useState<CashSessionPublic[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState<number>(1);
  const [totalTransactions, setTotalTransactions] = useState<number>(0);

  const fetchCashboxData = useCallback(async () => {
    if (!businessId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [summaryRes, txRes, catRes, sessRes] = await Promise.all([
        cashboxService.getSummary(businessId),
        cashboxService.listTransactions(businessId, { page, limit: 50 }),
        cashboxService.getCategories(businessId),
        cashboxService.getSessions(businessId, { limit: 10 }),
      ]);

      if (summaryRes.success && summaryRes.data) {
        setSummary(summaryRes.data);
      }
      if (txRes.success && txRes.data) {
        setTransactions(txRes.data.items || []);
        setTotalTransactions(txRes.data.total || 0);
      }
      if (catRes.success && catRes.data?.categories) {
        setCategories(catRes.data.categories);
      }
      if (sessRes.success && sessRes.data?.items) {
        setSessions(sessRes.data.items);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load cashbox data');
    } finally {
      setLoading(false);
    }
  }, [businessId, page]);

  useEffect(() => {
    fetchCashboxData();
  }, [fetchCashboxData]);

  return {
    summary,
    transactions,
    categories,
    sessions,
    loading,
    error,
    page,
    setPage,
    totalTransactions,
    refresh: fetchCashboxData,
  };
}
