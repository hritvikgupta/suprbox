export type SuprboxClientOptions = {
  baseUrl: string;
  apiKey: string;
  sessionId?: string;
  fetchImpl?: typeof fetch;
};

export type PolicyApplied = {
  capability?: string;
  appliedRuleIds?: number[];
  redacted?: string[];
  watermark?: boolean;
  noRawBytes?: boolean;
  noDownload?: boolean;
};

export type VaultSummary = { id: number; name: string; description: string };
export type DocSummary = {
  id: number;
  name: string;
  tag: string;
  sensitivity?: string;
  tags?: string[];
  size: string;
  modified: string;
};

function policyFromHeaders(response: Response): PolicyApplied {
  const headers = response.headers;
  const capability = headers.get('x-policy-capability') || undefined;
  const appliedRuleIds = headers.get('x-rules-applied')?.split(',').map(Number).filter(Number.isFinite);
  const redacted = headers.get('x-policy-redacted')?.split(',').filter(Boolean);
  return {
    capability,
    appliedRuleIds,
    redacted,
    watermark: headers.get('x-policy-watermark') === 'true',
    noRawBytes: headers.get('x-policy-no-raw-bytes') === 'true',
    noDownload: headers.get('x-policy-no-download') === 'true',
  };
}

export class SuprboxClient {
  private baseUrl: string;
  private apiKey: string;
  private sessionId?: string;
  private fetchImpl: typeof fetch;

  constructor(options: SuprboxClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.apiKey = options.apiKey;
    this.sessionId = options.sessionId;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async request(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.apiKey}`);
    if (this.sessionId) headers.set('X-Session-Id', this.sessionId);
    return this.fetchImpl(`${this.baseUrl}${path}`, { ...init, headers });
  }

  async listVaults(): Promise<{ agent: { name: string; scopes: string[] }; vaults: VaultSummary[] }> {
    const response = await this.request('/api/agent/vaults');
    if (!response.ok) throw new Error(`list_vaults_failed: ${response.status}`);
    return await response.json();
  }

  async openSession(input: { vaultId: number; ttlSeconds?: number }) {
    const response = await this.request('/api/agent/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!response.ok) throw new Error(`session_failed: ${response.status}`);
    const data = (await response.json()) as { sessionId: string; expiresAt: string };
    this.sessionId = data.sessionId;
    return data;
  }

  async listDocuments(vaultId: number): Promise<{ vault: { id: number; name: string }; documents: DocSummary[] }> {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs`);
    if (!response.ok) throw new Error(`list_documents_failed: ${response.status}`);
    return await response.json();
  }

  async readMetadata(vaultId: number, documentId: number) {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}`, {
      headers: { Accept: 'application/json', 'X-Suprbox-Op': 'read.metadata' },
    });
    if (response.status === 403) throw new Error('denied');
    if (response.status === 401) throw new Error('lease_expired');
    if (response.status === 202) return { status: 'pending' as const, body: await response.json(), policy: policyFromHeaders(response) };
    if (!response.ok) throw new Error(`read_metadata_failed: ${response.status}`);
    return { status: 'ok' as const, body: await response.json().catch(() => ({})), policy: policyFromHeaders(response) };
  }

  async readContent(vaultId: number, documentId: number) {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}`, {
      headers: { 'X-Suprbox-Op': 'read.content' },
    });
    if (response.status === 403) throw new Error('denied');
    if (response.status === 401) throw new Error('lease_expired');
    if (response.status === 202) return { status: 'pending' as const, text: '', policy: policyFromHeaders(response), body: await response.json() };
    if (!response.ok) throw new Error(`read_content_failed: ${response.status}`);
    return { status: 'ok' as const, text: await response.text(), policy: policyFromHeaders(response) };
  }

  async queryVault(vaultId: number, question: string, topK = 8) {
    const params = new URLSearchParams({ q: question, top_k: String(topK) });
    const response = await this.request(`/api/agent/vaults/${vaultId}/query?${params.toString()}`);
    if (response.status === 403) throw new Error('denied');
    if (response.status === 401) throw new Error('lease_expired');
    if (response.status === 202) {
      return { status: 'pending' as const, body: await response.json(), policy: policyFromHeaders(response) };
    }
    if (!response.ok) throw new Error(`query_vault_failed: ${response.status}`);
    const body = (await response.json()) as {
      answer: string;
      citations: Array<{
        memoryId: number;
        documentId: number;
        page: number | null;
        snippet: string;
        score: number;
      }>;
      trace?: Record<string, unknown>;
    };
    return { status: 'ok' as const, ...body, policy: policyFromHeaders(response) };
  }

  async readExcerpt(vaultId: number, documentId: number, maxPages = 1) {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}/excerpt?maxPages=${maxPages}`);
    if (response.status === 403) throw new Error('denied');
    if (response.status === 401) throw new Error('lease_expired');
    if (response.status === 202) {
      return { status: 'pending' as const, text: '', policy: policyFromHeaders(response), body: await response.json() };
    }
    if (!response.ok) throw new Error(`read_excerpt_failed: ${response.status}`);
    return { status: 'ok' as const, text: await response.text(), policy: policyFromHeaders(response) };
  }

  async download(vaultId: number, documentId: number) {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}/download`);
    if (response.status === 403) throw new Error('denied');
    if (response.status === 401) throw new Error('lease_expired');
    if (response.status === 202) {
      return { status: 'pending' as const, bytes: new Uint8Array(), mimeType: '', policy: policyFromHeaders(response), body: await response.json() };
    }
    if (!response.ok) throw new Error(`download_failed: ${response.status}`);
    const buffer = new Uint8Array(await response.arrayBuffer());
    return {
      status: 'ok' as const,
      bytes: buffer,
      mimeType: response.headers.get('content-type') ?? 'application/octet-stream',
      policy: policyFromHeaders(response),
    };
  }

  async createDocument(
    vaultId: number,
    input: {
      name: string;
      content: string | Uint8Array;
      mimeType?: string;
      sensitivity?: string;
      tags?: string[];
    },
  ) {
    const bytes =
      typeof input.content === 'string' ? new TextEncoder().encode(input.content) : input.content;
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const contentBase64 =
      typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');

    const response = await this.request(`/api/agent/vaults/${vaultId}/docs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: input.name,
        mime_type: input.mimeType ?? 'application/octet-stream',
        content_base64: contentBase64,
        sensitivity: input.sensitivity,
        tags: input.tags,
      }),
    });
    if (!response.ok) throw new Error(`create_document_failed: ${response.status}`);
    return (await response.json()) as {
      id: number;
      name: string;
      mimeType: string;
      sizeBytes: number;
      sensitivity: string;
      tags: string[];
      vault: { id: number; name: string };
    };
  }

  async writeDocument(vaultId: number, documentId: number, content: string, mimeType = 'text/plain') {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, mimeType }),
    });
    if (!response.ok) throw new Error(`write_failed: ${response.status}`);
    return await response.json();
  }

  async deleteDocument(vaultId: number, documentId: number) {
    const response = await this.request(`/api/agent/vaults/${vaultId}/docs/${documentId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error(`delete_failed: ${response.status}`);
    return await response.json();
  }

  async checkApproval(approvalId: number) {
    const response = await this.request(`/api/agent/approvals/${approvalId}`);
    if (!response.ok) throw new Error(`approval_check_failed: ${response.status}`);
    return await response.json();
  }
}
