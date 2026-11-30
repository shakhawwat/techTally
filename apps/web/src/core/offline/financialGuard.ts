import { ConnectivityService } from './connectivityService';

export class FinancialGuard {
  public static readonly messageEn = 'Internet connection required to complete this financial transaction.';
  public static readonly messageBn = 'এই আর্থিক লেনদেন সম্পন্ন করতে ইন্টারনেট সংযোগ প্রয়োজন।';

  public static canMutate(): { allowed: boolean; message: string; messageBn: string } {
    const connectivity = ConnectivityService.getInstance();
    if (!connectivity.isOnlineAndReachable()) {
      return {
        allowed: false,
        message: this.messageEn,
        messageBn: this.messageBn,
      };
    }
    return {
      allowed: true,
      message: '',
      messageBn: '',
    };
  }

  public static assertOnline(customMessage?: string): void {
    if (!ConnectivityService.getInstance().isOnlineAndReachable()) {
      throw new Error(customMessage || this.messageEn);
    }
  }
}
