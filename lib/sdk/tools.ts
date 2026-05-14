export const agentVaultTools = [
  {
    name: 'list_documents',
    description: 'List documents in a vault. Returns metadata only.',
    parameters: {
      type: 'object',
      properties: { vault_id: { type: 'integer', description: 'Vault id the agent has access to.' } },
      required: ['vault_id'],
    },
  },
  {
    name: 'read_metadata',
    description: 'Read a document card without the body. Always allowed if the agent can list the vault.',
    parameters: {
      type: 'object',
      properties: { document_id: { type: 'integer' } },
      required: ['document_id'],
    },
  },
  {
    name: 'read_content',
    description: 'Read the full extracted text of a document. May be capability-gated to excerpt or metadata, may be redacted, may require an approval.',
    parameters: {
      type: 'object',
      properties: { document_id: { type: 'integer' } },
      required: ['document_id'],
    },
  },
  {
    name: 'read_excerpt',
    description: 'Read the first N pages of a document. The server may further reduce N based on policy.',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'integer' },
        max_pages: { type: 'integer', minimum: 1, maximum: 100 },
      },
      required: ['document_id', 'max_pages'],
    },
  },
  {
    name: 'download_document',
    description: 'Download the raw bytes. Blocked when a Copy & download rule sets noDownload.',
    parameters: {
      type: 'object',
      properties: { document_id: { type: 'integer' } },
      required: ['document_id'],
    },
  },
  {
    name: 'create_document',
    description:
      'Create a brand-new document inside a vault. Use this to save the agent\'s own output (a report, a transcript, a generated file) into the drive. ' +
      'Requires write scope. Body must be base64-encoded; the server extracts text, detects PII, and auto-classifies sensitivity if not provided.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        name: { type: 'string' },
        mime_type: { type: 'string' },
        content_base64: { type: 'string' },
        sensitivity: { type: 'string' },
        tags: { type: 'array', items: { type: 'string' } },
      },
      required: ['vault_id', 'name', 'content_base64'],
    },
  },
  {
    name: 'write_document',
    description: 'Write or replace a document body. Requires write scope and is gated by Edit & delete rules.',
    parameters: {
      type: 'object',
      properties: {
        document_id: { type: 'integer' },
        content: { type: 'string' },
        mime_type: { type: 'string' },
      },
      required: ['document_id', 'content'],
    },
  },
  {
    name: 'delete_document',
    description: 'Delete a document permanently. Requires delete scope.',
    parameters: {
      type: 'object',
      properties: { document_id: { type: 'integer' } },
      required: ['document_id'],
    },
  },
  {
    name: 'open_session',
    description: 'Open a session lease for time-limited access. Required when a Session TTL rule is in force.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        ttl_seconds: { type: 'integer', minimum: 30, maximum: 86400 },
      },
      required: ['vault_id'],
    },
  },
] as const;

export type SuprboxToolName = (typeof agentVaultTools)[number]['name'];
