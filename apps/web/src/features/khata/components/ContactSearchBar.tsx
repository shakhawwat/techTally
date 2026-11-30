import React from 'react';

export interface ContactSearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  placeholder?: string;
}

export const ContactSearchBar: React.FC<ContactSearchBarProps> = ({
  searchQuery,
  onSearchChange,
  placeholder = 'নাম বা মোবাইল নম্বর খুঁজুন...',
}) => {
  return (
    <div className="khata-search-wrapper">
      <span className="khata-search-icon" aria-hidden="true">
        🔍
      </span>
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder={placeholder}
        className="khata-search-input"
        data-testid="khata-search-input"
      />
    </div>
  );
};
