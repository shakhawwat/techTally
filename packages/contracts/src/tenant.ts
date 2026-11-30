/**
 * @techytally/contracts - Multi-Tenant Database Foundation
 *
 * Defines authoritative types, identifiers, schema metadata, and tenant-scoping
 * primitives for the techyTally multi-business architecture.
 *
 * SECURITY DIRECTIVE:
 * Multi-tenant isolation MUST NOT rely solely on Mongoose query middleware,
 * because certain Mongoose operations, raw driver commands, and aggregation pipelines
 * can bypass middleware hooks. All repository-level operations and service queries
 * MUST enforce explicit { businessId } predicates and server-side authorization.
 */

export type EntityId = string;
export type BusinessId = string;
export type UserId = string;

/**
 * Auditable metadata tracking actors and contextual origin for records.
 */
export interface AuditMetadata {
  /** Identifier of the user who created the record */
  createdBy: UserId;
  /** Identifier of the user who last updated the record */
  updatedBy?: UserId;
  /** IP address from which the operation originated (for compliance / forensic audit) */
  ipAddress?: string;
  /** User-Agent header of the initiating client */
  userAgent?: string;
}

/**
 * Schema version tracking for evolutionary document schema migrations.
 */
export interface SchemaVersioned {
  /** Evolutionary schema version number (defaults to 1) */
  schemaVersion: number;
}

/**
 * Timestamps standard for all persisted entities.
 */
export interface Timestamped {
  createdAt: Date | string;
  updatedAt: Date | string;
}

/**
 * Core tenant-scoped entity interface.
 * All business-owned documents (Khata, Cashbox, Invoices, Transactions, etc.)
 * MUST implement this contract.
 */
export interface TenantScopedEntity extends Timestamped, SchemaVersioned {
  id: EntityId;
  businessId: BusinessId;
  audit?: AuditMetadata;
  isDeleted?: boolean;
  deletedAt?: Date | string | null;
}

/**
 * Tenant context injected into service and repository operations from validated auth tokens.
 */
export interface TenantContext {
  businessId: BusinessId;
  userId: UserId;
  userRole: string;
  requestId: string;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Strict repository filter forcing explicit tenant scoping.
 */
export type TenantScopedFilter<T> = T & {
  businessId: BusinessId;
};

/**
 * Base repository query options for multi-tenant data access.
 */
export interface RepositoryQueryOptions {
  includeDeleted?: boolean;
  session?: unknown; // Supports MongoDB ClientSession for multi-document ACID transactions
}
