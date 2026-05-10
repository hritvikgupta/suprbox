import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { eq } from 'drizzle-orm';
import * as schema from '../lib/db/schema';
import bcrypt from 'bcryptjs';

const email = process.argv[2] || 'hritvik2920@gmail.com';
const name = process.argv[3] || email.split('@')[0];
const password = process.argv[4] || 'password';

const sqlite = new Database('./sqlite.db');
sqlite.pragma('journal_mode = WAL');
const db = drizzle(sqlite, { schema });

async function seed() {
  // Find or create user
  let user = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  if (!user) {
    const passwordHash = await bcrypt.hash(password, 10);
    db.insert(schema.users).values({ email, name, passwordHash }).run();
    user = db.select().from(schema.users).where(eq(schema.users.email, email)).get();
  }

  if (!user) throw new Error('Failed to create user');
  const userId = user.id;

  // Check existing
  const existingVaults = db.select().from(schema.vaults).where(eq(schema.vaults.userId, userId)).all();
  if (existingVaults.length > 0) {
    console.log('Already seeded for', email);
    process.exit(0);
  }

  // Seed vaults
  const vaultData = [
    { name: 'HR & People', description: 'Policies, contracts, onboarding', icon: 'Building', color: 'purple', status: 'Active', docs: 312, dot: 'green' },
    { name: 'Finance', description: 'Reports, invoices, budgets', icon: 'ChartBar', color: 'teal', status: 'Active', docs: 541, dot: 'green' },
    { name: 'Engineering', description: 'Specs, runbooks, architecture', icon: 'Code', color: 'blue', status: 'Review', docs: 894, dot: 'amber' },
    { name: 'Legal', description: 'Contracts, NDAs, compliance', icon: 'Gavel', color: 'coral', status: 'Active', docs: 228, dot: 'green' },
    { name: 'Marketing', description: 'Campaigns, brand assets, decks', icon: 'Megaphone', color: 'amber', status: 'Active', docs: 410, dot: 'green' },
    { name: 'IT & Infra', description: 'Network maps, incident docs', icon: 'Server', color: 'teal', status: 'Locked', docs: 182, dot: 'red' },
  ];

  for (const v of vaultData) {
    db.insert(schema.vaults).values({ ...v, userId }).run();
  }

  const allVaults = db.select().from(schema.vaults).where(eq(schema.vaults.userId, userId)).all();
  const financeVault = allVaults.find((v: any) => v.name === 'Finance');
  const hrVault = allVaults.find((v: any) => v.name === 'HR & People');
  const legalVault = allVaults.find((v: any) => v.name === 'Legal');
  const engVault = allVaults.find((v: any) => v.name === 'Engineering');

  if (financeVault) {
    db.insert(schema.documents).values([
      { userId, vaultId: financeVault.id, name: '2024 reports/', icon: 'Folder', modified: '3 days ago', size: '42 files', tag: 'Internal', tagClass: 'tag-internal' },
      { userId, vaultId: financeVault.id, name: 'invoices-q3/', icon: 'Folder', modified: '1 wk ago', size: '128 files', tag: 'Confidential', tagClass: 'tag-confidential' },
      { userId, vaultId: financeVault.id, name: 'Q3-financials.pdf', icon: 'FileSpreadsheet', modified: '2 days ago', size: '2.1 MB', tag: 'Confidential', tagClass: 'tag-confidential' },
      { userId, vaultId: financeVault.id, name: 'revenue-model.xlsx', icon: 'FileSpreadsheet', modified: '5 days ago', size: '820 KB', tag: 'Internal', tagClass: 'tag-internal' },
      { userId, vaultId: financeVault.id, name: 'budget-2025.pdf', icon: 'FileText', modified: '1 wk ago', size: '1.4 MB', tag: 'Restricted', tagClass: 'tag-restricted' },
      { userId, vaultId: financeVault.id, name: 'salaries-2024.xlsx', icon: 'FileSpreadsheet', modified: '2 wk ago', size: '450 KB', tag: 'Restricted', tagClass: 'tag-restricted' },
    ]).run();
  }

  db.insert(schema.rules).values([
    { userId, title: 'PII guard', description: 'Block any request for documents containing personal identifiable information (SSN, email, addresses) without explicit approval.', hits: 3, icon: 'Shield', color: 'coral' },
    { userId, title: 'Salary data restriction', description: 'Prevent read access to payroll and salary files for all requesters except HR-certified service accounts.', hits: 0, icon: 'EyeOff', color: 'amber' },
    { userId, title: 'Business hours only', description: 'Restrict document access to Mon–Fri 8am–8pm company time. All other access denied.', hits: 0, icon: 'Clock', color: 'teal' },
    { userId, title: 'Read-only Legal vault', description: 'All requesters get read-only access to the Legal vault. Write and delete operations are fully blocked.', hits: 0, icon: 'FileX', color: 'purple' },
    { userId, title: 'Rate limit', description: 'Cap each connecting service at 500 document reads per hour. Excess requests are queued and flagged for review.', hits: 0, icon: 'AlertTriangle', color: 'amber' },
    { userId, title: 'Audit on Finance reads', description: 'Every read access to the Finance vault triggers an audit log entry with requester ID, timestamp, and document name.', hits: 41, icon: 'ListFilter', color: 'blue' },
  ]).run();

  if (financeVault) {
    db.insert(schema.permissions).values([
      { userId, vaultId: financeVault.id, key: 'key_sales_001', owner: 'Sales team', lastAccess: '2 min ago', level: 'Read', status: 'Active', dot: 'green' },
      { userId, vaultId: financeVault.id, key: 'key_research_003', owner: 'Research bot', lastAccess: '8 min ago', level: 'Read', status: 'Limited', dot: 'amber' },
      { userId, vaultId: financeVault.id, key: 'key_analytics_004', owner: 'Analytics pipeline', lastAccess: '1 hr ago', level: 'Read+Write', status: 'Active', dot: 'green' },
    ]).run();
  }

  db.insert(schema.auditLogs).values([
    { userId, ts: '2026-05-07 14:32', key: 'key_sales_001', doc: 'Q3-financials.pdf', vault: 'Finance', action: 'Read', result: 'Allowed', badge: 'badge-read' },
    { userId, ts: '2026-05-07 14:28', key: 'key_research_003', doc: 'salaries-2024.xlsx', vault: 'HR & People', action: 'Read', result: 'Denied', badge: 'badge-deny' },
    { userId, ts: '2026-05-07 14:11', key: 'key_docgen_002', doc: 'onboarding-guide.docx', vault: 'HR & People', action: 'Write', result: 'Allowed', badge: 'badge-read' },
    { userId, ts: '2026-05-07 13:45', key: 'key_analytics_004', doc: 'contracts-q4.pdf', vault: 'Legal', action: 'Read', result: 'Rule hit', badge: 'badge-warn' },
    { userId, ts: '2026-05-07 12:30', key: 'key_support_005', doc: 'product-specs-v2.md', vault: 'Engineering', action: 'Read', result: 'Allowed', badge: 'badge-read' },
    { userId, ts: '2026-05-07 11:17', key: 'key_marketing_006', doc: 'server-config.yml', vault: 'IT & Infra', action: 'Read', result: 'Denied', badge: 'badge-deny' },
  ]).run();

  db.insert(schema.monitorEvents).values([
    { userId, vaultId: financeVault?.id, type: 'read', icon: 'Eye', key: 'key_sales_001', action: 'read', file: 'Q3-financials.pdf', vault: 'Finance', badge: 'badge-read', label: 'Read', time: '2 min ago' },
    { userId, vaultId: hrVault?.id, type: 'deny', icon: 'Ban', key: 'key_research_003', action: 'denied access to', file: 'salaries-2024.xlsx', vault: 'HR', badge: 'badge-deny', label: 'Denied', time: '8 min ago' },
    { userId, vaultId: hrVault?.id, type: 'write', icon: 'Pencil', key: 'key_docgen_002', action: 'updated', file: 'onboarding-guide.docx', vault: 'HR', badge: 'badge-write', label: 'Write', time: '21 min ago' },
    { userId, vaultId: legalVault?.id, type: 'rule', icon: 'AlertTriangle', key: 'key_analytics_004', action: 'triggered PII rule on', file: 'contracts-q4.pdf', vault: 'Legal', badge: 'badge-warn', label: 'Rule hit', time: '1 hr ago' },
    { userId, vaultId: engVault?.id, type: 'read', icon: 'Eye', key: 'key_support_005', action: 'read', file: 'product-specs-v2.md', vault: 'Engineering', badge: 'badge-read', label: 'Read', time: '2 hr ago' },
  ]).run();

  console.log('Seeded successfully for', email, 'userId:', userId);
}

seed().catch(console.error);
