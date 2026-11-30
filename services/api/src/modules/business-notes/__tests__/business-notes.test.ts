import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { Server } from 'node:http';
import { createApp } from '../../../app';
import { connectDatabase, disconnectDatabase } from '../../../database';
import { connectRedis, disconnectRedis } from '../../../redis';
import { AuthService } from '../../auth/auth.service';
import { BusinessService } from '../../businesses/business.service';
import { BusinessNoteModel } from '../business-note.model';
import { UserModel } from '../../auth/user.model';
import { NoteCategory, NoteStatus } from '@techytally/contracts';

describe('Business Notes Module & Tenant Isolation Tests', () => {
  let server: Server;
  let baseUrl: string;

  let ownerTokenA = '';
  let ownerUserAId = '';
  let businessAId = '';

  let ownerTokenB = '';
  let ownerUserBId = '';
  let businessBId = '';

  before(async () => {
    await connectDatabase();
    await connectRedis();

    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (typeof addr === 'object' && addr !== null) {
          baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
        }
        resolve();
      });
    });

    const rand = Math.floor(Math.random() * 899999 + 100000);

    // Business A & Owner
    const regA = await AuthService.register(
      {
        email: `notes_owner_a_${rand}@example.com`,
        fullName: 'Notes Owner A',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserAId = regA.user.id;
    ownerTokenA = regA.accessToken;
    const userDocA = await UserModel.findOne({ publicId: ownerUserAId });
    const bizA = await BusinessService.createBusiness(
      {
        name: 'Notes Retail A',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Dhaka',
        phone: '01700000001'
      },
      userDocA!
    );
    businessAId = bizA.business.id;

    // Business B & Owner
    const regB = await AuthService.register(
      {
        email: `notes_owner_b_${rand}@example.com`,
        fullName: 'Notes Owner B',
        password: 'Password123!',
        preferredLanguage: 'bn'
      },
      {}
    );
    ownerUserBId = regB.user.id;
    ownerTokenB = regB.accessToken;
    const userDocB = await UserModel.findOne({ publicId: ownerUserBId });
    const bizB = await BusinessService.createBusiness(
      {
        name: 'Notes Retail B',
        businessType: 'RETAIL',
        currency: 'BDT',
        address: 'Chittagong',
        phone: '01700000002'
      },
      userDocB!
    );
    businessBId = bizB.business.id;
  });

  after(async () => {
    await BusinessNoteModel.deleteMany({
      businessPublicId: { $in: [businessAId, businessBId] }
    });
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
    await disconnectRedis();
    await disconnectDatabase();
  });

  it('Creates a persistent business note successfully', async () => {
    const res = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        title: 'Supplier follow-up next Monday',
        content: 'Check invoice #1043 with Rahim Brothers for wholesale price discount.',
        category: NoteCategory.SUPPLIER,
        isPinned: true
      })
    });

    assert.strictEqual(res.status, 201);
    const json: any = await res.json();
    assert.strictEqual(json.success, true);
    assert.ok(json.data.id.startsWith('bn_'));
    assert.strictEqual(json.data.title, 'Supplier follow-up next Monday');
    assert.strictEqual(json.data.category, NoteCategory.SUPPLIER);
    assert.strictEqual(json.data.isPinned, true);
    assert.strictEqual(json.data.status, NoteStatus.ACTIVE);
  });

  it('Rejects note creation with empty title or oversized content', async () => {
    const resEmptyTitle = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        title: '   ',
        content: 'Valid content'
      })
    });
    assert.strictEqual(resEmptyTitle.status, 400);

    const resHugeContent = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        title: 'Valid title',
        content: 'A'.repeat(10001)
      })
    });
    assert.strictEqual(resHugeContent.status, 400);
  });

  it('Lists notes with filtering by category, pinned status, and search query', async () => {
    // Create a general note
    await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        title: 'Store cleaning checklist',
        content: 'Ensure all racks are wiped before evening closing.',
        category: NoteCategory.GENERAL,
        isPinned: false
      })
    });

    // Filter by category SUPPLIER
    const resSupplier = await fetch(
      `${baseUrl}/businesses/${businessAId}/notes?category=${NoteCategory.SUPPLIER}`,
      {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      }
    );
    const jsonSupplier: any = await resSupplier.json();
    assert.strictEqual(jsonSupplier.success, true);
    assert.strictEqual(jsonSupplier.data.length, 1);
    assert.strictEqual(jsonSupplier.data[0].category, NoteCategory.SUPPLIER);

    // Search query
    const resSearch = await fetch(
      `${baseUrl}/businesses/${businessAId}/notes?search=cleaning`,
      {
        headers: { Authorization: `Bearer ${ownerTokenA}` }
      }
    );
    const jsonSearch: any = await resSearch.json();
    assert.strictEqual(jsonSearch.success, true);
    assert.strictEqual(jsonSearch.data.length, 1);
    assert.strictEqual(jsonSearch.data[0].title, 'Store cleaning checklist');
  });

  it('Updates an existing note', async () => {
    const listRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    const listJson: any = await listRes.json();
    const noteId = listJson.data[0].id;

    const patchRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes/${noteId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify({
        title: 'Updated Note Title',
        isPinned: false
      })
    });
    assert.strictEqual(patchRes.status, 200);
    const patchJson: any = await patchRes.json();
    assert.strictEqual(patchJson.data.title, 'Updated Note Title');
    assert.strictEqual(patchJson.data.isPinned, false);
  });

  it('Archives a note so it is excluded from active notes listing', async () => {
    const listRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    const listJson: any = await listRes.json();
    const noteId = listJson.data[0].id;

    const archiveRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes/${noteId}/archive`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    assert.strictEqual(archiveRes.status, 200);

    // Verify it is not in active notes
    const activeRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    const activeJson: any = await activeRes.json();
    const found = activeJson.data.some((n: any) => n.id === noteId);
    assert.strictEqual(found, false);
  });

  it('Imports offline notes idempotently by clientLocalId', async () => {
    const clientUuid = `local_note_uuid_${Date.now()}`;
    const importPayload = {
      notes: [
        {
          clientLocalId: clientUuid,
          title: 'Offline drafted note',
          content: 'Drafted in flutter app while offline without cellular network.',
          category: NoteCategory.CUSTOMER,
          isPinned: true
        }
      ]
    };

    // First import
    const res1 = await fetch(`${baseUrl}/businesses/${businessAId}/notes/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify(importPayload)
    });
    assert.strictEqual(res1.status, 200);
    const json1: any = await res1.json();
    assert.strictEqual(json1.data.importedCount, 1);
    assert.strictEqual(json1.data.skippedCount, 0);

    // Duplicate second import
    const res2 = await fetch(`${baseUrl}/businesses/${businessAId}/notes/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerTokenA}`
      },
      body: JSON.stringify(importPayload)
    });
    assert.strictEqual(res2.status, 200);
    const json2: any = await res2.json();
    assert.strictEqual(json2.data.importedCount, 0);
    assert.strictEqual(json2.data.skippedCount, 1);
  });

  it('Enforces strict tenant isolation: Business B cannot access notes of Business A', async () => {
    const listResA = await fetch(`${baseUrl}/businesses/${businessAId}/notes`, {
      headers: { Authorization: `Bearer ${ownerTokenA}` }
    });
    const listJsonA: any = await listResA.json();
    assert.ok(listJsonA.data.length > 0);
    const noteIdA = listJsonA.data[0].id;

    // User B attempts to access Business A endpoint
    const crossAccessRes = await fetch(`${baseUrl}/businesses/${businessAId}/notes/${noteIdA}`, {
      headers: { Authorization: `Bearer ${ownerTokenB}` }
    });
    assert.strictEqual(crossAccessRes.status, 403);

    // User B attempts to access noteIdA through businessB endpoint
    const crossFetchRes = await fetch(`${baseUrl}/businesses/${businessBId}/notes/${noteIdA}`, {
      headers: { Authorization: `Bearer ${ownerTokenB}` }
    });
    assert.strictEqual(crossFetchRes.status, 404);
  });
});
