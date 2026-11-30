import React from 'react';
import type { ContactPublic } from '../types/khata.types';
import { formatPoisha } from '../utils/money';
import { translations, Language } from '../../../core/i18n';

export interface ContactRowProps {
  contact: ContactPublic;
  lang: Language;
  onSelect: (contact: ContactPublic) => void;
}

export const ContactRow: React.FC<ContactRowProps> = ({
  contact,
  lang,
  onSelect,
}) => {
  const t = translations[lang];
  const isBn = lang === 'bn';

  const badgeClass =
    contact.contactType === 'CUSTOMER'
      ? 'khata-badge-customer'
      : contact.contactType === 'SUPPLIER'
      ? 'khata-badge-supplier'
      : 'khata-badge-both';

  const badgeLabel =
    contact.contactType === 'CUSTOMER'
      ? t.khataCustomers
      : contact.contactType === 'SUPPLIER'
      ? t.khataSuppliers
      : t.khataBoth;

  return (
    <tr
      onClick={() => onSelect(contact)}
      className="khata-table-row"
      data-testid={`contact-row-${contact.id}`}
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(contact);
        }
      }}
    >
      <td className="khata-contact-name">{contact.name}</td>
      <td>
        <span className={`khata-badge ${badgeClass}`}>{badgeLabel}</span>
      </td>
      <td className="khata-contact-phone">{contact.phone || '—'}</td>
      <td className="khata-due-receivable text-right">
        {contact.receivableDueMinor > 0
          ? formatPoisha(contact.receivableDueMinor, { isBengali: isBn })
          : '—'}
      </td>
      <td className="khata-due-payable text-right">
        {contact.payableDueMinor > 0
          ? formatPoisha(contact.payableDueMinor, { isBengali: isBn })
          : '—'}
      </td>
      <td className="text-center">
        <span className="khata-link-action">
          {t.khataStatementArrow || (isBn ? 'স্টেটমেন্ট →' : 'Statement →')}
        </span>
      </td>
    </tr>
  );
};
