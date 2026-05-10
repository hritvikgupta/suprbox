import { sqliteTable, text, integer, blob } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const vaults = sqliteTable('vaults', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull().default('Building'),
  color: text('color').notNull().default('purple'),
  status: text('status').notNull().default('Active'),
  docs: integer('docs').notNull().default(0),
  dot: text('dot').notNull().default('green'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const documents = sqliteTable('documents', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id'),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('FileText'),
  modified: text('modified').notNull(),
  size: text('size').notNull(),
  tag: text('tag').notNull().default('Internal'),
  tagClass: text('tag_class').notNull().default('tag-internal'),
  sensitivity: text('sensitivity'),
  tags: text('tags').notNull().default('[]'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const vaultDocuments = sqliteTable('vault_documents', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  vaultId: integer('vault_id').notNull(),
  documentId: integer('document_id').notNull(),
  addedAt: integer('added_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const documentBlobs = sqliteTable('document_blobs', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  documentId: integer('document_id').notNull().unique(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull().default(0),
  content: blob('content', { mode: 'buffer' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const documentIndex = sqliteTable('document_index', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  documentId: integer('document_id').notNull().unique(),
  extractedText: text('extracted_text').notNull().default(''),
  pageOffsets: text('page_offsets').notNull().default('[]'),
  detectedData: text('detected_data').notNull().default('[]'),
  inferredSensitivity: text('inferred_sensitivity'),
  inferredTags: text('inferred_tags').notNull().default('[]'),
  indexedAt: integer('indexed_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const rules = sqliteTable('rules', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  ruleType: text('rule_type').notNull().default('classification'),
  conditionField: text('condition_field').notNull().default('document.sensitivity'),
  operator: text('operator').notNull().default('in'),
  conditionValue: text('condition_value').notNull().default('Restricted'),
  action: text('action').notNull().default('deny'),
  severity: text('severity').notNull().default('medium'),
  config: text('config').notNull().default('{}'),
  hits: integer('hits').notNull().default(0),
  icon: text('icon').notNull().default('Shield'),
  color: text('color').notNull().default('coral'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const permissions = sqliteTable('permissions', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id').notNull(),
  key: text('key').notNull(),
  owner: text('owner').notNull(),
  lastAccess: text('last_access').notNull(),
  level: text('level').notNull(),
  status: text('status').notNull().default('Active'),
  dot: text('dot').notNull().default('green'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const agentKeys = sqliteTable('agent_keys', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  agentName: text('agent_name').notNull(),
  keyId: text('key_id').notNull().unique(),
  keySecretHash: text('key_secret_hash').notNull(),
  vaultIds: text('vault_ids').notNull().default('[]'),
  scopes: text('scopes').notNull().default('[]'),
  ratePerHour: integer('rate_per_hour').notNull().default(1000),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  lastUsedAt: integer('last_used_at', { mode: 'timestamp' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const agentSessions = sqliteTable('agent_sessions', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  sessionId: text('session_id').notNull().unique(),
  agentKeyId: integer('agent_key_id').notNull(),
  vaultId: integer('vault_id'),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const approvals = sqliteTable('approvals', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  agentKeyId: integer('agent_key_id').notNull(),
  ruleId: integer('rule_id'),
  documentId: integer('document_id').notNull(),
  operation: text('operation').notNull(),
  requestSnapshot: text('request_snapshot').notNull().default('{}'),
  status: text('status').notNull().default('pending'),
  decidedBy: integer('decided_by'),
  decidedAt: integer('decided_at', { mode: 'timestamp' }),
  reason: text('reason'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  ts: text('ts').notNull(),
  key: text('key').notNull(),
  doc: text('doc').notNull(),
  vault: text('vault').notNull(),
  action: text('action').notNull(),
  result: text('result').notNull(),
  badge: text('badge').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const monitorEvents = sqliteTable('monitor_events', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id'),
  type: text('type').notNull(),
  icon: text('icon').notNull(),
  key: text('key').notNull(),
  action: text('action').notNull(),
  file: text('file').notNull(),
  vault: text('vault').notNull(),
  badge: text('badge').notNull(),
  label: text('label').notNull(),
  time: text('time').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

export const userSettings = sqliteTable('user_settings', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull(),
  key: text('key').notNull(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});
