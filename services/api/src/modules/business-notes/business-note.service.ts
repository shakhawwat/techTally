import {
  NoteCategory,
  NoteStatus,
  BusinessNotePublic,
  CreateBusinessNoteRequest,
  UpdateBusinessNoteRequest,
  ImportBusinessNoteItem,
  ImportBusinessNotesResult
} from '@techytally/contracts';
import { BusinessNoteModel, IBusinessNoteDocument } from './business-note.model';

export interface ListNotesQuery {
  category?: NoteCategory;
  status?: NoteStatus;
  search?: string;
  isPinned?: boolean;
  limit?: number;
  skip?: number;
}

export class BusinessNoteService {
  /**
   * Creates a new persistent business note.
   */
  public static async createNote(
    businessPublicId: string,
    userPublicId: string,
    input: CreateBusinessNoteRequest
  ): Promise<BusinessNotePublic> {
    const title = input.title?.trim();
    const content = input.content?.trim();

    if (!title || title.length < 1 || title.length > 200) {
      throw new Error('INVALID_NOTE_TITLE: Title must be between 1 and 200 characters.');
    }
    if (!content || content.length < 1 || content.length > 10000) {
      throw new Error('INVALID_NOTE_CONTENT: Content must be between 1 and 10000 characters.');
    }

    const category = input.category || NoteCategory.GENERAL;
    const isPinned = input.isPinned ?? false;

    const note = await BusinessNoteModel.create({
      businessPublicId,
      title,
      content,
      category,
      isPinned,
      status: NoteStatus.ACTIVE,
      createdByUserPublicId: userPublicId,
      updatedByUserPublicId: userPublicId
    });

    return note.toPublic();
  }

  /**
   * Updates an existing note.
   */
  public static async updateNote(
    businessPublicId: string,
    notePublicId: string,
    userPublicId: string,
    input: UpdateBusinessNoteRequest
  ): Promise<BusinessNotePublic> {
    const note = await BusinessNoteModel.findOne({
      publicId: notePublicId,
      businessPublicId
    });

    if (!note) {
      throw new Error(`NOTE_NOT_FOUND: Note ${notePublicId} not found for business.`);
    }

    if (input.title !== undefined) {
      const title = input.title.trim();
      if (!title || title.length < 1 || title.length > 200) {
        throw new Error('INVALID_NOTE_TITLE: Title must be between 1 and 200 characters.');
      }
      note.title = title;
    }

    if (input.content !== undefined) {
      const content = input.content.trim();
      if (!content || content.length < 1 || content.length > 10000) {
        throw new Error('INVALID_NOTE_CONTENT: Content must be between 1 and 10000 characters.');
      }
      note.content = content;
    }

    if (input.category !== undefined) {
      note.category = input.category;
    }

    if (input.isPinned !== undefined) {
      note.isPinned = input.isPinned;
    }

    if (input.status !== undefined) {
      note.status = input.status;
    }

    note.updatedByUserPublicId = userPublicId;
    await note.save();

    return note.toPublic();
  }

  /**
   * Archives a note.
   */
  public static async archiveNote(
    businessPublicId: string,
    notePublicId: string,
    userPublicId: string
  ): Promise<BusinessNotePublic> {
    return this.updateNote(businessPublicId, notePublicId, userPublicId, {
      status: NoteStatus.ARCHIVED
    });
  }

  /**
   * Retrieves single note by public ID.
   */
  public static async getNoteById(
    businessPublicId: string,
    notePublicId: string
  ): Promise<BusinessNotePublic> {
    const note = await BusinessNoteModel.findOne({
      publicId: notePublicId,
      businessPublicId
    });

    if (!note) {
      throw new Error(`NOTE_NOT_FOUND: Note ${notePublicId} not found.`);
    }

    return note.toPublic();
  }

  /**
   * Lists and searches business notes.
   */
  public static async listNotes(
    businessPublicId: string,
    query: ListNotesQuery = {}
  ): Promise<{ notes: BusinessNotePublic[]; total: number }> {
    const filter: Record<string, any> = { businessPublicId };

    if (query.status) {
      filter.status = query.status;
    } else {
      // Default to active notes if not specified
      filter.status = NoteStatus.ACTIVE;
    }

    if (query.category) {
      filter.category = query.category;
    }

    if (query.isPinned !== undefined) {
      filter.isPinned = query.isPinned;
    }

    if (query.search && query.search.trim()) {
      const searchRegex = new RegExp(query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: searchRegex }, { content: searchRegex }];
    }

    const limit = Math.min(Math.max(query.limit ?? 50, 1), 100);
    const skip = Math.max(query.skip ?? 0, 0);

    const [docs, total] = await Promise.all([
      BusinessNoteModel.find(filter)
        .sort({ isPinned: -1, updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      BusinessNoteModel.countDocuments(filter)
    ]);

    return {
      notes: docs.map((d: IBusinessNoteDocument) => d.toPublic()),
      total
    };
  }

  /**
   * Safe idempotent import of client-side local notes.
   */
  public static async importNotes(
    businessPublicId: string,
    userPublicId: string,
    items: ImportBusinessNoteItem[]
  ): Promise<ImportBusinessNotesResult> {
    let importedCount = 0;
    let skippedCount = 0;
    const importedNotes: BusinessNotePublic[] = [];

    for (const item of items) {
      const title = item.title?.trim();
      const content = item.content?.trim();

      if (!title || !content) {
        skippedCount++;
        continue;
      }

      // Check if note with same clientLocalId or exact title+content already exists
      if (item.clientLocalId) {
        const existing = await BusinessNoteModel.findOne({
          businessPublicId,
          clientLocalId: item.clientLocalId
        });
        if (existing) {
          skippedCount++;
          importedNotes.push(existing.toPublic());
          continue;
        }
      }

      const note = await BusinessNoteModel.create({
        businessPublicId,
        title: title.slice(0, 200),
        content: content.slice(0, 10000),
        category: item.category || NoteCategory.GENERAL,
        isPinned: item.isPinned ?? false,
        status: NoteStatus.ACTIVE,
        createdByUserPublicId: userPublicId,
        updatedByUserPublicId: userPublicId,
        clientLocalId: item.clientLocalId || null
      });

      importedCount++;
      importedNotes.push(note.toPublic());
    }

    return {
      importedCount,
      skippedCount,
      notes: importedNotes
    };
  }
}
