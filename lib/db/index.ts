import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'sqlite.db');

let dbInstance: ReturnType<typeof drizzle> | null = null;

function ensureRulesColumns(sqlite: Database.Database) {
  const ruleColumns = sqlite.prepare("PRAGMA table_info('rules')").all() as Array<{ name: string }>;
  const existing = new Set(ruleColumns.map((column) => column.name));
  const columns: Array<[string, string]> = [
    ['rule_type', "text NOT NULL DEFAULT 'classification'"],
    ['condition_field', "text NOT NULL DEFAULT 'document.sensitivity'"],
    ['operator', "text NOT NULL DEFAULT 'in'"],
    ['condition_value', "text NOT NULL DEFAULT 'Restricted'"],
    ['action', "text NOT NULL DEFAULT 'deny'"],
    ['severity', "text NOT NULL DEFAULT 'medium'"],
    ['config', "text NOT NULL DEFAULT '{}'"],
  ];

  for (const [name, definition] of columns) {
    if (!existing.has(name)) {
      sqlite.prepare(`ALTER TABLE rules ADD COLUMN ${name} ${definition}`).run();
    }
  }
}

function ensureDocumentsVaultIdNullable(sqlite: Database.Database) {
  const cols = sqlite.prepare("PRAGMA table_info('documents')").all() as Array<{ name: string; notnull: number }>;
  const vaultIdCol = cols.find((col) => col.name === 'vault_id');
  if (!vaultIdCol || vaultIdCol.notnull === 0) return;
  sqlite.exec(`
    BEGIN;
    CREATE TABLE documents_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      vault_id INTEGER,
      name TEXT NOT NULL,
      icon TEXT NOT NULL DEFAULT 'FileText',
      modified TEXT NOT NULL,
      size TEXT NOT NULL,
      tag TEXT NOT NULL DEFAULT 'Internal',
      tag_class TEXT NOT NULL DEFAULT 'tag-internal',
      created_at INTEGER
    );
    INSERT INTO documents_new (id, user_id, vault_id, name, icon, modified, size, tag, tag_class, created_at)
      SELECT id, user_id, vault_id, name, icon, modified, size, tag, tag_class, created_at FROM documents;
    DROP TABLE documents;
    ALTER TABLE documents_new RENAME TO documents;
    COMMIT;
  `);
}

function ensureDocumentsManualMetadata(sqlite: Database.Database) {
  const cols = sqlite.prepare("PRAGMA table_info('documents')").all() as Array<{ name: string }>;
  const existing = new Set(cols.map((c) => c.name));
  if (!existing.has('sensitivity')) {
    sqlite.prepare(`ALTER TABLE documents ADD COLUMN sensitivity text`).run();
  }
  if (!existing.has('tags')) {
    sqlite.prepare(`ALTER TABLE documents ADD COLUMN tags text NOT NULL DEFAULT '[]'`).run();
  }
}

function ensureVaultDocuments(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS vault_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      vault_id INTEGER NOT NULL,
      document_id INTEGER NOT NULL,
      added_at INTEGER,
      UNIQUE (vault_id, document_id)
    );
    INSERT OR IGNORE INTO vault_documents (vault_id, document_id, added_at)
      SELECT vault_id, id, created_at FROM documents WHERE vault_id IS NOT NULL;
  `);
}

function ensureUserSettings(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS user_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      key TEXT NOT NULL,
      value TEXT NOT NULL,
      updated_at INTEGER
    );
  `);
  // Old schema declared user_id UNIQUE — that prevents storing more than one
  // keyed setting per user. Detect that constraint and rebuild without it,
  // replacing it with a (user_id, key) compound unique.
  const indexes = sqlite.prepare("PRAGMA index_list('user_settings')").all() as Array<{ name: string; unique: number }>;
  let hasBadUnique = false;
  for (const idx of indexes) {
    if (idx.unique !== 1) continue;
    const cols = sqlite.prepare(`PRAGMA index_info('${idx.name}')`).all() as Array<{ name: string }>;
    if (cols.length === 1 && cols[0].name === 'user_id') {
      hasBadUnique = true;
      break;
    }
  }
  if (hasBadUnique) {
    sqlite.exec(`
      BEGIN;
      CREATE TABLE user_settings_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        key TEXT NOT NULL,
        value TEXT NOT NULL,
        updated_at INTEGER,
        UNIQUE (user_id, key)
      );
      INSERT INTO user_settings_new (id, user_id, key, value, updated_at)
        SELECT id, user_id, key, value, updated_at FROM user_settings;
      DROP TABLE user_settings;
      ALTER TABLE user_settings_new RENAME TO user_settings;
      COMMIT;
    `);
  } else {
    sqlite.exec(`CREATE UNIQUE INDEX IF NOT EXISTS user_settings_user_key_idx ON user_settings (user_id, key);`);
  }
}

function ensurePhase2PlusTables(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS document_blobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      content BLOB NOT NULL,
      created_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS document_index (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER NOT NULL UNIQUE,
      extracted_text TEXT NOT NULL DEFAULT '',
      page_offsets TEXT NOT NULL DEFAULT '[]',
      detected_data TEXT NOT NULL DEFAULT '[]',
      inferred_sensitivity TEXT,
      inferred_tags TEXT NOT NULL DEFAULT '[]',
      indexed_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS agent_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      agent_name TEXT NOT NULL,
      key_id TEXT NOT NULL UNIQUE,
      key_secret_hash TEXT NOT NULL,
      vault_ids TEXT NOT NULL DEFAULT '[]',
      scopes TEXT NOT NULL DEFAULT '[]',
      rate_per_hour INTEGER NOT NULL DEFAULT 1000,
      expires_at INTEGER,
      revoked_at INTEGER,
      last_used_at INTEGER,
      created_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS agent_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL UNIQUE,
      agent_key_id INTEGER NOT NULL,
      vault_id INTEGER,
      expires_at INTEGER NOT NULL,
      created_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS approvals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      agent_key_id INTEGER NOT NULL,
      rule_id INTEGER,
      document_id INTEGER NOT NULL,
      operation TEXT NOT NULL,
      request_snapshot TEXT NOT NULL DEFAULT '{}',
      status TEXT NOT NULL DEFAULT 'pending',
      decided_by INTEGER,
      decided_at INTEGER,
      reason TEXT,
      created_at INTEGER
    );
  `);
}

export function getDb() {
  if (!dbInstance) {
    const sqlite = new Database(dbPath);
    sqlite.pragma('journal_mode = WAL');
    ensureRulesColumns(sqlite);
    ensurePhase2PlusTables(sqlite);
    ensureDocumentsVaultIdNullable(sqlite);
    ensureDocumentsManualMetadata(sqlite);
    ensureVaultDocuments(sqlite);
    ensureUserSettings(sqlite);
    dbInstance = drizzle(sqlite, { schema });
  }
  return dbInstance;
}
