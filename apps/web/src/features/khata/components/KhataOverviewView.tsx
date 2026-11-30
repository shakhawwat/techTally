import React from 'react';
import { Language } from '../../../core/i18n';
import { KhataDashboard } from './KhataDashboard';

interface Props {
  businessId: string;
  lang: Language;
  onSwitchBusiness?: () => void;
  onOpenCashbox?: () => void;
  onOpenInventory?: () => void;
}

export const KhataOverviewView: React.FC<Props> = ({
  businessId,
  lang,
  onSwitchBusiness,
  onOpenCashbox,
  onOpenInventory,
}) => {
  return (
    <KhataDashboard
      businessId={businessId}
      lang={lang}
      onSwitchBusiness={onSwitchBusiness}
      onOpenCashbox={onOpenCashbox}
      onOpenInventory={onOpenInventory}
    />
  );
};
