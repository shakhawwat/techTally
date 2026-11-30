import { useState, useEffect, useCallback } from 'react';
import { khataService } from '../services/khataService';
import type {
  ContactPublic,
  KhataDashboardSummaryPublic,
  ContactType,
} from '../types/khata.types';

export function useKhata(businessId: string | null) {
  const [summary, setSummary] = useState<KhataDashboardSummaryPublic | null>(null);
  const [contacts, setContacts] = useState<ContactPublic[]>([]);
  const [selectedContact, setSelectedContact] = useState<ContactPublic | null>(null);
  const [filterType, setFilterType] = useState<ContactType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    if (!businessId) return;
    const res = await khataService.getSummary(businessId);
    if (res.success && res.data) {
      setSummary(res.data);
    }
  }, [businessId]);

  const fetchContacts = useCallback(async () => {
    if (!businessId) return;
    const params: { type?: ContactType; search?: string } = {};
    if (filterType !== 'ALL') params.type = filterType;
    if (searchQuery.trim()) params.search = searchQuery.trim();

    const res = await khataService.listContacts(businessId, params);
    if (res.success && res.data) {
      const rawList = Array.isArray(res.data)
        ? res.data
        : Array.isArray((res.data as any).contacts)
        ? (res.data as any).contacts
        : Array.isArray((res.data as any).items)
        ? (res.data as any).items
        : [];
      setContacts(rawList);
      // update selectedContact if currently viewed
      if (selectedContact) {
        const updated = rawList.find((c: any) => c.id === selectedContact.id);
        if (updated) setSelectedContact(updated);
      }
    } else {
      setContacts([]);
    }
  }, [businessId, filterType, searchQuery, selectedContact]);

  const refreshAll = useCallback(async () => {
    if (!businessId) return;
    setIsLoading(true);
    setError(null);
    try {
      await Promise.all([fetchSummary(), fetchContacts()]);
    } catch (err: any) {
      setError(err.message || 'Failed to load Khata data');
    } finally {
      setIsLoading(false);
    }
  }, [businessId, fetchSummary, fetchContacts]);

  useEffect(() => {
    refreshAll();
  }, [businessId, filterType]);

  return {
    summary,
    contacts,
    selectedContact,
    setSelectedContact,
    filterType,
    setFilterType,
    searchQuery,
    setSearchQuery,
    isLoading,
    error,
    refreshAll,
  };
}
