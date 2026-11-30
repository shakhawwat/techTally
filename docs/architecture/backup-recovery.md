# Secure Backup & Isolated Restore Verification Architecture

## Overview
Financial accounting software requires deterministic data preservation and truthful disaster recovery verification. The techyTally Backup Subsystem implements encrypted database archives and isolated restore verification without ever endangering production data.

---

## 1. Backup Creation Pipeline
- Storage Directory: `storage/backups/` (created with `0700` restrictive filesystem permissions).
- Tooling: Standard MongoDB Database Tools binary `mongodump`.
- Cryptographic Pipeline:
  1. `mongodump --uri="<uri>" --db="<dbName>" --archive` writes binary BSON archive stream to stdout.
  2. Stream is piped through an AES-256-GCM cipher with a unique 12-byte initialization vector (IV) per backup.
  3. SHA-256 hash stream computes the checksum of the encrypted artifact simultaneously.
  4. Encrypted file is written to disk with `0600` permissions (`bkp_<id>.enc`).
  5. Authentication tag (`authTagHex`) and `ivHex` are recorded in `BackupRecordModel`.

---

## 2. Isolated Restore Verification Pipeline
Restoring an unverified backup directly over production databases is catastrophic. techyTally enforces an isolated verification sandbox:

1. **Integrity Validation**: Computes SHA-256 hash of `bkp_<id>.enc` on disk and compares against stored `checksumSha256`. If mismatched, halts immediately.
2. **Decryption**: Decrypts archive stream in memory using AES-256-GCM and stored `authTagHex`.
3. **Isolated Target Database**:
   - Generates an ephemeral target name: `techytally_restore_verify_<timestamp>`.
   - **Live database `techytally_dev` is NEVER touched or modified.**
4. **Restoration Execution**:
   - `mongorestore --uri="<uri>" --nsFrom="<sourceDb>.*" --nsTo="<targetIsolatedDb>.*" --archive --drop`.
   - Streams decrypted archive into `mongorestore.stdin`.
5. **Trial Balance Reconciliation**:
   - Connects to the isolated database.
   - Counts collections and restored documents.
   - Traverses `journal_entries`: verifies `totalDebitMinor === totalCreditMinor`.
6. **Ephemeral Teardown**:
   - Immediately executes `db.dropDatabase()` on the isolated temporary database.
   - Closes database connection.
   - Updates `BackupRecordModel` to `status: RESTORE_VERIFIED`.

---

## 3. RBAC Enforcement
- Backup endpoints require `BusinessPermission.BACKUP_STATUS`.
- Only `OWNER` and `ADMIN` roles possess this permission.
- Unauthorized roles (`CASHIER`, `VIEWER`, etc.) are rejected with HTTP 403 Forbidden.
