import React, { useState } from 'react';
import { khataService } from '../services/khataService';
import type { ContactPublic, ContactType } from '../types/khata.types';
import { translations, Language } from '../../../core/i18n';

interface Props {
  businessId: string;
  lang: Language;
  contact?: ContactPublic | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddContactModal: React.FC<Props> = ({
  businessId,
  lang,
  contact,
  onClose,
  onSuccess,
}) => {
  const t = translations[lang];
  const isEdit = !!contact;

  const [name, setName] = useState(contact?.name || '');
  const [contactType, setContactType] = useState<ContactType>(contact?.contactType || 'CUSTOMER');
  const [phone, setPhone] = useState(contact?.phone || '');
  const [address, setAddress] = useState(contact?.address || '');
  const [notes, setNotes] = useState(contact?.notes || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.valNameRequired);
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      if (isEdit) {
        const res = await khataService.updateContact(businessId, contact.id, {
          name: name.trim(),
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        if (!res.success) throw new Error(res.error?.message || 'Failed to update contact');
      } else {
        const res = await khataService.createContact(businessId, {
          name: name.trim(),
          contactType,
          phone: phone.trim() || undefined,
          address: address.trim() || undefined,
          notes: notes.trim() || undefined,
        });
        if (!res.success) throw new Error(res.error?.message || 'Failed to create contact');
      }
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="khata-modal-backdrop">
      <div className="khata-modal-card">
        <div className="khata-modal-header">
          <h3 className="khata-modal-title">
            {isEdit ? (lang === 'bn' ? 'কন্টাক্ট এডিট করুন' : 'Edit Contact') : t.khataAddContactBtn}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="khata-modal-close"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="khata-error-state" style={{ padding: '12px', fontSize: '0.8125rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!isEdit && (
            <div className="khata-form-group">
              <label className="khata-label">{t.khataContactType}</label>
              <div className="khata-btn-group-segmented">
                {(['CUSTOMER', 'SUPPLIER', 'BOTH'] as ContactType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setContactType(type)}
                    className={`khata-segmented-btn ${contactType === type ? 'active' : ''}`}
                  >
                    {type === 'CUSTOMER' ? t.khataCustomers : type === 'SUPPLIER' ? t.khataSuppliers : t.khataBoth}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="khata-form-group">
            <label className="khata-label">{t.khataContactName} *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'bn' ? 'যেমন: রহিম আহমেদ' : 'e.g. Rahim Ahmed'}
              className="khata-input"
              required
            />
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataContactPhone}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="০১XXXXXXXXX"
              className="khata-input"
            />
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataContactAddress}</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={lang === 'bn' ? 'দোকানের ঠিকানা বা এলাকা' : 'Shop address / locality'}
              className="khata-input"
            />
          </div>

          <div className="khata-form-group">
            <label className="khata-label">{t.khataNotes}</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder={lang === 'bn' ? 'মন্তব্য বা অতিরিক্ত বিবরণ' : 'Optional remarks'}
              className="khata-textarea"
            />
          </div>

          <div className="khata-modal-actions">
            <button
              type="button"
              onClick={onClose}
              className="khata-secondary-btn"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="khata-primary-btn"
            >
              {isSubmitting ? t.loading : t.khataSave}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
