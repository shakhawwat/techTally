import { TrialBalancePublic } from '@techytally/contracts';
import { AccountingService } from '../accounting/accounting.service';
import { PeriodHelper } from './period.helper';

export class TrialBalanceReportService {
  public static async generateReport(
    businessPublicId: string,
    options?: {
      asOfDate?: string;
      timezone?: string;
    }
  ): Promise<TrialBalancePublic> {
    const { asOfDateStr } = PeriodHelper.resolveAsOfDate(options?.asOfDate, options?.timezone);
    return AccountingService.getTrialBalance(businessPublicId, { asOfDate: asOfDateStr });
  }
}
