/**
 * Compatibility shim: callers in upload paths still import
 * `ingestIntoMemories` from `@/lib/documents/memories` — re-export from the
 * new in-process implementation in `@/lib/memories/ingest`.
 */
export { ingestIntoMemories } from '@/lib/memories/ingest';
