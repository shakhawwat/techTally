# Backup & Restore Verification Testing

## Objective
Verify that `mongodump` database archives are encrypted using AES-256-GCM, validated with SHA-256 integrity checksums, and restored into an isolated temporary database for trial balance verification without modifying production data.

---

## Test Implementation
File: `services/api/src/modules/backups/__tests__/backups.test.ts` (6 tests)

### Test Scenarios
1. **Tool Detection**:
   Verifies that `mongodump` and `mongorestore` are correctly detected in host PATH.
2. **Encrypted Archive Creation**:
   Spawns `mongodump --archive`, streams through AES-256-GCM cipher, computes SHA-256 checksum, writes encrypted file to `storage/backups/`, and transitions status to `BACKUP_COMPLETED`.
3. **Isolated Restore & GL Verification**:
   - Reads encrypted archive, verifies checksum.
   - Decrypts stream and feeds to `mongorestore` targeting ephemeral namespace `techytally_restore_verify_<timestamp>`.
   - Counts collections and documents in the ephemeral database.
   - Verifies trial balance debit == credit across restored `journal_entries`.
   - Drops ephemeral database immediately.
   - Confirms that live `techytally_dev` database remained untouched throughout the entire verification run.
4. **Tamper Detection**:
   Appends corrupted bytes to an encrypted backup artifact on disk. Confirms `verifyRestore()` halts with a checksum mismatch and marks status `RESTORE_VERIFICATION_FAILED`.
5. **Truthful Status Reporting**:
   Confirms `/businesses/:businessId/backups/status` reports accurate timestamps and tool readiness.
6. **RBAC Guard**:
   Confirms `VIEWER` role cannot trigger backups or restore verifications (HTTP 403 Forbidden).

---

## Execution Command
```bash
cd services/api && NODE_ENV=test npx tsx --test src/modules/backups/__tests__/backups.test.ts
```
Result: 6 / 6 tests passed.
