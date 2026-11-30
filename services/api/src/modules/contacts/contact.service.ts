import { ContactModel } from './contact.model';
import { CreateContactInput, UpdateContactInput } from './contact.validation';
import { ContactPublic, ContactStatus } from '@techytally/contracts';
import { normalizePhoneNumber } from '../../shared/phone';
import { AuditService } from '../audit/audit.service';

export class ContactService {
  public static async createContact(
    businessPublicId: string,
    input: CreateContactInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<ContactPublic> {
    const phoneNormalized = normalizePhoneNumber(input.phone);

    const name = (input.displayName || input.name || '').trim();

    const createdDocs = await ContactModel.create([
      {
        businessPublicId,
        contactType: input.contactType,
        displayName: name,
        phone: input.phone?.trim() || null,
        phoneNormalized,
        address: input.address?.trim() || null,
        notes: input.notes?.trim() || null,
        creditLimitMinor: input.creditLimitMinor ?? null,
        status: ContactStatus.ACTIVE,
        createdByUserPublicId: userPublicId
      }
    ]);

    const contact = createdDocs[0];
    if (!contact) {
      throw new Error('FAILED_TO_CREATE_CONTACT');
    }

    await AuditService.record({
      eventType: 'CONTACT.CREATED',
      actor: {
        userId: userPublicId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent
      },
      target: {
        businessId: businessPublicId,
        entityType: 'Contact',
        entityId: contact.publicId
      },
      details: {
        contactType: contact.contactType,
        displayName: contact.displayName
      },
      status: 'SUCCESS'
    });

    return contact.toPublic();
  }

  public static async listContacts(
    businessPublicId: string,
    options?: {
      contactType?: string;
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    }
  ): Promise<{ contacts: ContactPublic[]; total: number; page: number; limit: number; totalPages: number }> {
    const page = Math.max(1, options?.page || 1);
    const limit = Math.min(100, Math.max(1, options?.limit || 20));
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { businessPublicId };

    if (options?.contactType) {
      filter.contactType = options.contactType.toUpperCase();
    }
    if (options?.status) {
      filter.status = options.status;
    } else {
      filter.status = ContactStatus.ACTIVE; // default to active contacts
    }

    if (options?.search && options.search.trim()) {
      const q = options.search.trim();
      const phoneNorm = normalizePhoneNumber(q);
      const searchRegex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const orClauses: any[] = [{ displayName: searchRegex }, { phone: searchRegex }];
      if (phoneNorm) {
        orClauses.push({ phoneNormalized: phoneNorm });
      }
      filter.$or = orClauses;
    }

    const [total, contacts] = await Promise.all([
      ContactModel.countDocuments(filter),
      ContactModel.find(filter).sort({ displayName: 1 }).skip(skip).limit(limit)
    ]);

    return {
      contacts: contacts.map((c) => c.toPublic()),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  public static async getContactById(
    businessPublicId: string,
    contactPublicId: string
  ): Promise<ContactPublic | null> {
    const contact = await ContactModel.findOne({
      businessPublicId,
      publicId: contactPublicId
    });
    return contact ? contact.toPublic() : null;
  }

  public static async updateContact(
    businessPublicId: string,
    contactPublicId: string,
    input: UpdateContactInput,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<ContactPublic> {
    const contact = await ContactModel.findOne({
      businessPublicId,
      publicId: contactPublicId
    });

    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Contact ${contactPublicId} was not found in this business.`);
    }

    if (input.displayName !== undefined) contact.displayName = input.displayName.trim();
    if (input.contactType !== undefined) contact.contactType = input.contactType;
    if (input.phone !== undefined) {
      contact.phone = input.phone?.trim() || null;
      contact.phoneNormalized = normalizePhoneNumber(input.phone);
    }
    if (input.address !== undefined) contact.address = input.address?.trim() || null;
    if (input.notes !== undefined) contact.notes = input.notes?.trim() || null;
    if (input.creditLimitMinor !== undefined) contact.creditLimitMinor = input.creditLimitMinor;

    await contact.save();

    await AuditService.record({
      eventType: 'CONTACT.UPDATED',
      actor: {
        userId: userPublicId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent
      },
      target: {
        businessId: businessPublicId,
        entityType: 'Contact',
        entityId: contact.publicId
      },
      details: {
        displayName: contact.displayName
      },
      status: 'SUCCESS'
    });

    return contact.toPublic();
  }

  public static async archiveContact(
    businessPublicId: string,
    contactPublicId: string,
    userPublicId: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<ContactPublic> {
    const contact = await ContactModel.findOne({
      businessPublicId,
      publicId: contactPublicId
    });

    if (!contact) {
      throw new Error(`CONTACT_NOT_FOUND: Contact ${contactPublicId} was not found in this business.`);
    }

    contact.status = ContactStatus.ARCHIVED;
    await contact.save();

    await AuditService.record({
      eventType: 'CONTACT.ARCHIVED',
      actor: {
        userId: userPublicId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent
      },
      target: {
        businessId: businessPublicId,
        entityType: 'Contact',
        entityId: contact.publicId
      },
      details: {
        status: ContactStatus.ARCHIVED
      },
      status: 'SUCCESS'
    });

    return contact.toPublic();
  }
}
