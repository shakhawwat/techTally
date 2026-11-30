import {
  CreateBusinessRequest,
  UpdateBusinessRequest,
  BusinessPublic,
  BusinessMembershipPublic,
  BusinessRole
} from '@techytally/contracts';
import { BusinessModel, IBusinessDocument } from './business.model';
import { BusinessMembershipModel } from './membership.model';
import { IUserDocument } from '../auth/user.model';
import { generatePublicId } from '../../shared/id';
import { withTransaction } from '../../database';
import { AuditService } from '../audit/audit.service';
import { AccountingService } from '../accounting/accounting.service';

export interface BusinessCreationResult {
  business: BusinessPublic;
  membership: BusinessMembershipPublic;
}

export class BusinessService {
  /**
   * Atomically creates a new business and establishes the owner membership within a transaction.
   */
  public static async createBusiness(
    input: CreateBusinessRequest,
    user: IUserDocument,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<BusinessCreationResult> {
    const businessPublicId = generatePublicId('biz');

    let createdBusiness!: IBusinessDocument;
    let createdMembershipPublic!: BusinessMembershipPublic;

    await withTransaction(async (session) => {
      // 1. Create Business Document
      const createdBusinesses = await BusinessModel.create(
        [
          {
            publicId: businessPublicId,
            name: input.name.trim(),
            businessType: input.businessType.trim(),
            category: input.category?.trim(),
            ownerUserId: user._id,
            ownerUserPublicId: user.publicId,
            phone: input.phone?.trim(),
            address: input.address?.trim(),
            currency: input.currency?.trim() || 'BDT',
            timezone: input.timezone?.trim() || 'Asia/Dhaka',
            preferredLanguage: input.preferredLanguage || user.preferredLanguage || 'bn',
            status: 'active'
          }
        ],
        { session }
      );

      const business = createdBusinesses[0];
      if (!business) {
        throw new Error('FAILED_TO_CREATE_BUSINESS');
      }

      // 2. Create Owner Membership Document
      const createdMemberships = await BusinessMembershipModel.create(
        [
          {
            businessId: business._id,
            businessPublicId: business.publicId,
            userId: user._id,
            userPublicId: user.publicId,
            role: BusinessRole.OWNER,
            status: 'active',
            joinedAt: new Date()
          }
        ],
        { session }
      );

      const membership = createdMemberships[0];
      if (!membership) {
        throw new Error('FAILED_TO_CREATE_MEMBERSHIP');
      }

      createdBusiness = business;
      createdMembershipPublic = membership.toPublic();

      // Automatically provision default chart of accounts within the transaction
      await AccountingService.provisionDefaultAccounts(businessPublicId, session);
    });

    // Record audit outside transaction
    await AuditService.record({
      eventType: 'BUSINESS.CREATED',
      actor: {
        userId: user.publicId,
        userEmail: user.email,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent
      },
      target: {
        entityType: 'Business',
        entityId: createdBusiness.publicId,
        businessId: createdBusiness.publicId
      },
      details: {
        name: createdBusiness.name,
        businessType: createdBusiness.businessType
      },
      status: 'SUCCESS'
    });

    return {
      business: createdBusiness.toPublic(),
      membership: createdMembershipPublic
    };
  }

  /**
   * Lists all businesses associated with the authenticated user via active memberships.
   */
  public static async listUserBusinesses(userPublicId: string): Promise<BusinessPublic[]> {
    const memberships = await BusinessMembershipModel.find({
      userPublicId,
      status: 'active'
    });

    if (memberships.length === 0) {
      return [];
    }

    const businessPublicIds = memberships.map((m) => m.businessPublicId);

    const businesses = await BusinessModel.find({
      publicId: { $in: businessPublicIds },
      status: 'active'
    }).sort({ createdAt: -1 });

    return businesses.map((b) => b.toPublic());
  }

  /**
   * Retrieves business details by public identifier.
   */
  public static async getBusinessById(businessPublicId: string): Promise<BusinessPublic> {
    const business = await BusinessModel.findOne({
      publicId: businessPublicId,
      status: 'active'
    });

    if (!business) {
      throw new Error('BUSINESS_NOT_FOUND');
    }

    return business.toPublic();
  }

  /**
   * Updates permitted business details.
   */
  public static async updateBusiness(
    businessPublicId: string,
    updates: UpdateBusinessRequest,
    user: IUserDocument,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<BusinessPublic> {
    const business = await BusinessModel.findOne({
      publicId: businessPublicId,
      status: 'active'
    });

    if (!business) {
      throw new Error('BUSINESS_NOT_FOUND');
    }

    // Only allow updating permitted fields
    if (updates.name !== undefined) business.name = updates.name.trim();
    if (updates.category !== undefined) business.category = updates.category.trim();
    if (updates.phone !== undefined) business.phone = updates.phone.trim();
    if (updates.address !== undefined) business.address = updates.address.trim();
    if (updates.preferredLanguage !== undefined) business.preferredLanguage = updates.preferredLanguage;

    await business.save();

    await AuditService.record({
      eventType: 'BUSINESS.UPDATED',
      actor: {
        userId: user.publicId,
        userEmail: user.email,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent
      },
      target: {
        entityType: 'Business',
        entityId: business.publicId,
        businessId: business.publicId
      },
      details: {
        updatedFields: Object.keys(updates)
      },
      status: 'SUCCESS'
    });

    return business.toPublic();
  }

  /**
   * Retrieves current user's membership and permissions in a specific business.
   */
  public static async getMembership(
    businessPublicId: string,
    userPublicId: string
  ): Promise<BusinessMembershipPublic> {
    const membership = await BusinessMembershipModel.findOne({
      businessPublicId,
      userPublicId
    });

    if (!membership) {
      throw new Error('MEMBERSHIP_NOT_FOUND');
    }

    return membership.toPublic();
  }
}
