import { IUserDocument } from '../modules/auth/user.model';
import { BusinessRole, BusinessPermission } from '@techytally/contracts';

declare global {
  namespace Express {
    interface Request {
      id?: string;
      user?: IUserDocument;
      tenant?: {
        businessId: string;
        role: BusinessRole;
        permissions: BusinessPermission[];
      };
    }
  }
}

export {};
