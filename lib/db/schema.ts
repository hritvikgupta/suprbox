import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const vaults = pgTable('vaults', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  icon: text('icon').notNull().default('Building'),
  color: text('color').notNull().default('purple'),
  status: text('status').notNull().default('Active'),
  docs: integer('docs').notNull().default(0),
  dot: text('dot').notNull().default('green'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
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
  // R2 object storage references
  objectKey: text('object_key'),
  mimeType: text('mime_type'),
  sizeBytes: integer('size_bytes').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const vaultDocuments = pgTable(
  'vault_documents',
  {
    id: serial('id').primaryKey(),
    vaultId: integer('vault_id').notNull(),
    documentId: integer('document_id').notNull(),
    addedAt: timestamp('added_at', { withTimezone: true }).defaultNow(),
  },
  (t) => ({
    uq: uniqueIndex('vault_documents_vault_doc_idx').on(t.vaultId, t.documentId),
  }),
);

export const documentIndex = pgTable('document_index', {
  id: serial('id').primaryKey(),
  documentId: integer('document_id').notNull().unique(),
  extractedText: text('extracted_text').notNull().default(''),
  pageOffsets: text('page_offsets').notNull().default('[]'),
  detectedData: text('detected_data').notNull().default('[]'),
  inferredSensitivity: text('inferred_sensitivity'),
  inferredTags: text('inferred_tags').notNull().default('[]'),
  indexedAt: timestamp('indexed_at', { withTimezone: true }).defaultNow(),
});

export const rules = pgTable('rules', {
  id: serial('id').primaryKey(),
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
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const permissions = pgTable('permissions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id').notNull(),
  key: text('key').notNull(),
  owner: text('owner').notNull(),
  lastAccess: text('last_access').notNull(),
  level: text('level').notNull(),
  status: text('status').notNull().default('Active'),
  dot: text('dot').notNull().default('green'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const agentKeys = pgTable('agent_keys', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  agentName: text('agent_name').notNull(),
  keyId: text('key_id').notNull().unique(),
  keySecretHash: text('key_secret_hash').notNull(),
  vaultIds: text('vault_ids').notNull().default('[]'),
  scopes: text('scopes').notNull().default('[]'),
  ratePerHour: integer('rate_per_hour').notNull().default(1000),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const agentSessions = pgTable('agent_sessions', {
  id: serial('id').primaryKey(),
  sessionId: text('session_id').notNull().unique(),
  agentKeyId: integer('agent_key_id').notNull(),
  vaultId: integer('vault_id'),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const approvals = pgTable('approvals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  agentKeyId: integer('agent_key_id').notNull(),
  ruleId: integer('rule_id'),
  documentId: integer('document_id').notNull(),
  operation: text('operation').notNull(),
  requestSnapshot: text('request_snapshot').notNull().default('{}'),
  status: text('status').notNull().default('pending'),
  decidedBy: integer('decided_by'),
  decidedAt: timestamp('decided_at', { withTimezone: true }),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  ts: text('ts').notNull(),
  key: text('key').notNull(),
  doc: text('doc').notNull(),
  vault: text('vault').notNull(),
  action: text('action').notNull(),
  result: text('result').notNull(),
  badge: text('badge').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const monitorEvents = pgTable('monitor_events', {
  id: serial('id').primaryKey(),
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
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const chatSessions = pgTable('chat_sessions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  vaultId: integer('vault_id').notNull(),
  title: text('title').notNull().default('New chat'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

export const chatMessages = pgTable('chat_messages', {
  id: serial('id').primaryKey(),
  sessionId: integer('session_id').notNull(),
  role: text('role').notNull(), // 'user' | 'assistant' | 'system' | 'tool'
  parts: text('parts').notNull().default('[]'), // JSON-encoded UIMessage parts
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const userSettings = pgTable(
  'user_settings',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').notNull(),
    key: text('key').notNull(),
    value: text('value').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (t) => ({
    uq: uniqueIndex('user_settings_user_key_idx').on(t.userId, t.key),
  }),
);
