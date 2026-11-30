import React, { useState } from 'react';
import type { ContactPublic, ContactType } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';
import { AddContactModal } from './AddContactModal';
import { ContactDetailView } from './ContactDetailView';
import { ContactSearchBar } from './ContactSearchBar';
import { ContactTypeFilters } from './ContactTypeFilters';
import { ContactList } from './ContactList';

interface Props {
  businessId: string;
  lang: Language;
  contacts: ContactPublic[];
  selectedContact: ContactPublic | null;
  onSelectContact: (contact: ContactPublic | null) => void;
  filterType: ContactType | 'ALL';
  onFilterChange: (type: ContactType | 'ALL') => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  isLoading: boolean;
  onRefresh: () => void;
}

export const ContactDirectoryView: React.FC<Props> = ({
  businessId,
  lang,
  contacts,
  selectedContact,
  onSelectContact,
  filterType,
  onFilterChange,
  searchQuery,
  onSearchChange,
  isLoading,
  onRefresh,
}) => {
  const t = translations[lang];
  const [activeModal, setActiveModal] = useState<'ADD' | null>(null);

  if (selectedContact) {
    return (
      <ContactDetailView
        businessId={businessId}
        lang={lang}
        contact={selectedContact}
        contacts={contacts}
        onBack={() => onSelectContact(null)}
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <div className="khata-directory-section" data-testid="khata-directory-section">
      {/* Search, Filter Toolbar & Add Button */}
      <div className="khata-toolbar">
        <div className="khata-toolbar-left">
          <ContactSearchBar
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            placeholder={t.khataSearchPlaceholder}
          />
          <ContactTypeFilters
            filterType={filterType}
            onFilterChange={onFilterChange}
            lang={lang}
          />
        </div>

        <button
          type="button"
          onClick={() => setActiveModal('ADD')}
          className="khata-primary-btn"
          data-testid="khata-add-contact-btn"
        >
          <span>{t.khataAddContactBtn}</span>
        </button>
      </div>

      {/* Contacts List / Table */}
      <ContactList
        contacts={contacts}
        lang={lang}
        isLoading={isLoading}
        onSelectContact={onSelectContact}
        onAddContact={() => setActiveModal('ADD')}
      />

      {activeModal === 'ADD' && (
        <AddContactModal
          businessId={businessId}
          lang={lang}
          onClose={() => setActiveModal(null)}
          onSuccess={() => {
            setActiveModal(null);
            onRefresh();
          }}
        />
      )}
    </div>
  );
};
