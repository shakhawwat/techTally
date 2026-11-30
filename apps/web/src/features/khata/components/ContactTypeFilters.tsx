import React from 'react';
import type { ContactType } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';

export interface ContactTypeFiltersProps {
  filterType: ContactType | 'ALL';
  onFilterChange: (type: ContactType | 'ALL') => void;
  lang: Language;
}

export const ContactTypeFilters: React.FC<ContactTypeFiltersProps> = ({
  filterType,
  onFilterChange,
  lang,
}) => {
  const t = translations[lang];

  const filters: { type: ContactType | 'ALL'; label: string }[] = [
    { type: 'ALL', label: t.khataAllContacts },
    { type: 'CUSTOMER', label: t.khataCustomers },
    { type: 'SUPPLIER', label: t.khataSuppliers },
  ];

  return (
    <div className="khata-filter-pillgroup" role="group" aria-label="Contact Filters">
      {filters.map(({ type, label }) => {
        const isActive = filterType === type;
        return (
          <button
            key={type}
            type="button"
            onClick={() => onFilterChange(type)}
            className={`khata-filter-btn ${isActive ? 'active' : ''}`}
            data-testid={`khata-filter-${type.toLowerCase()}`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};
