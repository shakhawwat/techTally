import React from 'react';
import type { ContactPublic } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';
import { ContactRow } from './ContactRow';
import { EmptyContactsState } from './EmptyContactsState';
import { KhataLoadingState } from './KhataLoadingState';

export interface ContactListProps {
  contacts: ContactPublic[];
  lang: Language;
  isLoading: boolean;
  onSelectContact: (contact: ContactPublic) => void;
  onAddContact: () => void;
}

export const ContactList: React.FC<ContactListProps> = ({
  contacts,
  lang,
  isLoading,
  onSelectContact,
  onAddContact,
}) => {
  const t = translations[lang];
  const contactList = Array.isArray(contacts) ? contacts : [];

  if (isLoading) {
    return <KhataLoadingState lang={lang} />;
  }

  if (contactList.length === 0) {
    return <EmptyContactsState lang={lang} onAddContact={onAddContact} />;
  }

  return (
    <div className="khata-table-container">
      <table className="khata-table" aria-label="Customer and Supplier Ledger">
        <thead>
          <tr>
            <th>{t.khataContactName}</th>
            <th>{t.khataContactType}</th>
            <th>{t.khataContactPhone}</th>
            <th className="text-right" style={{ color: '#EA580C' }}>
              {t.khataReceivableDue}
            </th>
            <th className="text-right" style={{ color: '#2563EB' }}>
              {t.khataPayableDue}
            </th>
            <th className="text-center">{t.khataAction}</th>
          </tr>
        </thead>
        <tbody>
          {contactList.map((contact) => (
            <ContactRow
              key={contact.id}
              contact={contact}
              lang={lang}
              onSelect={onSelectContact}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
};
