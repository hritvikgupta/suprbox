export const agentVaultTools = [
  {
    name: 'list_vaults',
    description: 'List the vaults this key can reach. Use this first; every other tool needs a vault_id you got here.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    name: 'open_session',
    description: 'Open a session lease for a vault. Required only when a Session TTL rule is in force in that vault.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        ttl_seconds: { type: 'integer', minimum: 30, maximum: 86400 },
      },
      required: ['vault_id'],
    },
  },
  {
    name: 'list_documents',
    description: 'List documents in a vault. Returns metadata only — never gated by content rules.',
    parameters: {
      type: 'object',
      properties: { vault_id: { type: 'integer' } },
      required: ['vault_id'],
    },
  },
  {
    name: 'read_metadata',
    description: "Read a document's card without the body. Doc must be a member of the named vault.",
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
      },
      required: ['vault_id', 'document_id'],
    },
  },
  {
    name: 'read_content',
    description:
      'Read the full extracted text. May be capped to excerpt or metadata, redacted, watermarked, or held for approval based on the vault rules. Inspect policy.appliedRuleIds and policy.redacted in the response to know what was constrained.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
      },
      required: ['vault_id', 'document_id'],
    },
  },
  {
    name: 'read_excerpt',
    description: 'Read the first N pages. The server may further reduce N based on Read scope rules.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
        max_pages: { type: 'integer', minimum: 1, maximum: 100 },
      },
      required: ['vault_id', 'document_id', 'max_pages'],
    },
  },
  {
    name: 'download_document',
    description: 'Download the raw bytes (PDF/DOCX/etc.). Blocked when a Copy & download rule sets noDownload.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
      },
      required: ['vault_id', 'document_id'],
    },
  },
  {
    name: 'create_document',
    description:
      'Create a NEW document inside a vault. Requires write scope on the key. ' +
      'Use this when the agent needs to save its own output (a report, a transcript, a screenshot, etc.) into the drive. ' +
      'Pass the body as base64. The server will extract text, detect PII, and auto-classify sensitivity unless you pin it via the sensitivity argument.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        name: { type: 'string', description: 'Filename including extension, e.g. "q3-summary.md".' },
        mime_type: { type: 'string', description: 'MIME type. Defaults to application/octet-stream.' },
        content_base64: {
          type: 'string',
          description: 'Document body encoded as base64. Hard cap of 25 MB after decoding.',
        },
        sensitivity: {
          type: 'string',
          description: 'Optional sensitivity (Internal / Confidential / Restricted). If omitted the server infers it.',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional free-form tags.',
        },
      },
      required: ['vault_id', 'name', 'content_base64'],
    },
  },
  {
    name: 'write_document',
    description: 'Replace a document body. Requires write scope on the key and is gated by Edit & delete rules.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
        content: { type: 'string' },
        mime_type: { type: 'string' },
      },
      required: ['vault_id', 'document_id', 'content'],
    },
  },
  {
    name: 'delete_document',
    description:
      "Remove this document from this vault. Requires delete scope. Other vaults still have it; a delete here is scoped to the named vault.",
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        document_id: { type: 'integer' },
      },
      required: ['vault_id', 'document_id'],
    },
  },
  {
    name: 'query_vault',
    description:
      'Ask a natural-language question and get a synthesized answer drawn from every document in the named vault. Use this when you do not know which document holds the answer, or when the answer spans multiple docs (e.g. "where are the investor details?", "what is the total ARR across these contracts?"). The response includes citations — call read_content or read_excerpt on those document_ids to drill in.',
    parameters: {
      type: 'object',
      properties: {
        vault_id: { type: 'integer' },
        question: { type: 'string' },
        top_k: { type: 'integer', minimum: 1, maximum: 20 },
      },
      required: ['vault_id', 'question'],
    },
  },
] as const;

export type SuprboxToolName = (typeof agentVaultTools)[number]['name'];
