'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  History,
  ListFilter,
  MessageSquare,
  Paperclip,
  Plus,
  Search,
  Send,
  Sparkle,
  Trash2,
  X,
} from 'lucide-react';
import { useVaultChat, type ChatSession } from './VaultChatContext';

function partText(parts: unknown): string {
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((p: any) => p?.type === 'text')
    .map((p: any) => p.text as string)
    .join('');
}

type ToolStep = {
  name: string;
  state: 'input-streaming' | 'input-available' | 'output-available' | 'output-error';
  input?: any;
  output?: any;
  errorText?: string;
};

function toolSteps(m: UIMessage): ToolStep[] {
  const out: ToolStep[] = [];
  for (const p of (m.parts || []) as any[]) {
    if (!p?.type) continue;
    if (typeof p.type === 'string' && p.type.startsWith('tool-')) {
      out.push({
        name: p.type.replace(/^tool-/, ''),
        state: p.state,
        input: p.input,
        output: p.output,
        errorText: p.errorText,
      });
    }
  }
  return out;
}

/**
 * Standalone header — rendered by AppLayout in row 1, col 3 so it aligns
 * pixel-perfectly with the main topbar at 46px.
 */
export function VaultChatHeader({
  vaultName,
  onClose,
}: {
  vaultName: string;
  onClose: () => void;
}) {
  const { sessions, activeSessionId, actions } = useVaultChat();
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyBtnRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownPos, setDropdownPos] = useState<{ top: number; right: number } | null>(null);

  const computePos = useCallback(() => {
    const btn = historyBtnRef.current;
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    setDropdownPos({
      top: r.bottom + 6,
      right: Math.max(8, window.innerWidth - r.right),
    });
  }, []);

  useLayoutEffect(() => {
    if (!historyOpen) {
      setDropdownPos(null);
      return;
    }
    computePos();
    const handler = () => computePos();
    window.addEventListener('resize', handler);
    window.addEventListener('scroll', handler, true);
    return () => {
      window.removeEventListener('resize', handler);
      window.removeEventListener('scroll', handler, true);
    };
  }, [historyOpen, computePos]);

  useEffect(() => {
    if (!historyOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (historyBtnRef.current?.contains(target)) return;
      if (dropdownRef.current?.contains(target)) return;
      setHistoryOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setHistoryOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [historyOpen]);

  const iconBtnStyle: React.CSSProperties = {
    width: 24,
    height: 24,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--line)',
    borderRadius: 6,
    background: 'var(--surface)',
    color: 'var(--ink-2)',
    cursor: 'pointer',
    flexShrink: 0,
  };

  return (
    <div
      style={{
        height: 46,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 14px',
        background: 'var(--surface)',
        borderLeft: '0.5px solid var(--line)',
        borderBottom: '0.5px solid var(--line)',
      }}
    >
      <div
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--accent-2)',
          color: 'var(--accent)',
          flexShrink: 0,
        }}
      >
        <MessageSquare size={13} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: 'var(--ink)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={vaultName}
        >
          {vaultName}
        </div>
      </div>

      <button
        ref={historyBtnRef}
        type="button"
        onClick={() => setHistoryOpen((v) => !v)}
        title="Chat history"
        style={{
          ...iconBtnStyle,
          borderColor: historyOpen ? 'var(--accent)' : 'var(--line)',
          color: historyOpen ? 'var(--accent)' : 'var(--ink-2)',
        }}
        disabled={!actions}
      >
        <History size={12} />
      </button>
      {historyOpen && dropdownPos && typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: 'fixed',
              top: dropdownPos.top,
              right: dropdownPos.right,
              zIndex: 9999,
              width: 280,
              maxHeight: 360,
              overflowY: 'auto',
              padding: 6,
              background: 'var(--surface)',
              border: '0.5px solid var(--line)',
              borderRadius: 8,
              boxShadow: '0 14px 36px rgba(0,0,0,0.18)',
            }}
          >
            <div
              style={{
                padding: '4px 8px 6px',
                fontSize: 10.5,
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: 'var(--muted-2)',
              }}
            >
              Chat history
            </div>
            {sessions.length === 0 ? (
              <div style={{ padding: '8px 10px', fontSize: 12, color: 'var(--muted)' }}>
                No saved chats yet.
              </div>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    actions?.onSelect(s.id);
                    setHistoryOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 8px',
                    borderRadius: 6,
                    background: s.id === activeSessionId ? 'var(--surface-sunk)' : 'transparent',
                    cursor: 'pointer',
                  }}
                >
                  <MessageSquare size={11} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--ink)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {s.title}
                    </div>
                    {s.updatedAt && (
                      <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                        {new Date(s.updatedAt).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      actions?.onDelete(s.id);
                    }}
                    title="Delete chat"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--muted)',
                      padding: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>,
          document.body,
        )}

      <button
        type="button"
        onClick={() => actions?.onNew()}
        title="New chat"
        style={iconBtnStyle}
        disabled={!actions}
      >
        <Plus size={12} />
      </button>

      <button
        type="button"
        onClick={onClose}
        style={iconBtnStyle}
        title="Close chat"
      >
        <X size={12} />
      </button>
    </div>
  );
}

/**
 * Trigger button — render this inside the vault header next to Upload.
 */
export function ChatToggleButton({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className="btn"
      onClick={onToggle}
      style={
        open
          ? { background: 'var(--accent-2)', color: 'var(--accent)', borderColor: 'var(--accent)' }
          : undefined
      }
    >
      <Sparkle size={13} /> Chat
    </button>
  );
}

/**
 * Inline sidebar — render as a flex/grid sibling of the main page content.
 * Pushes the page layout instead of overlaying it.
 */
export default function ChatPanel({
  vaultId,
  vaultName,
  onClose,
}: {
  vaultId: number;
  vaultName: string;
  onClose: () => void;
}) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const {
    sessions,
    activeSessionId,
    setSessions,
    setActiveSessionId,
    setActions,
  } = useVaultChat();
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);

  // Keep latest sessionId in a ref so the transport body callback always reads
  // the up-to-date value even though `useChat` was created once.
  const sessionIdRef = useRef<number | null>(null);
  sessionIdRef.current = activeSessionId;

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `/api/vaults/${vaultId}/ask`,
        prepareSendMessagesRequest: ({ id, messages, body, ...rest }) => ({
          ...rest,
          body: {
            ...(body || {}),
            id,
            messages,
            sessionId: sessionIdRef.current,
          },
        }),
      }),
    [vaultId],
  );

  const { messages, sendMessage, status, error, stop, setMessages } = useChat({
    transport,
    messages: initialMessages,
  });
  const isStreaming = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isStreaming]);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  const refreshSessions = useCallback(async () => {
    const res = await fetch(`/api/vaults/${vaultId}/chats`);
    if (!res.ok) return;
    const data = (await res.json()) as { sessions: ChatSession[] };
    setSessions(data.sessions);
  }, [vaultId]);

  // Initial load: fetch sessions, hydrate the most recent one if any.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/vaults/${vaultId}/chats`);
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { sessions: ChatSession[] };
      if (cancelled) return;
      setSessions(data.sessions);
      if (data.sessions.length > 0) {
        await loadSession(data.sessions[0].id);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaultId]);

  async function loadSession(sid: number) {
    setActiveSessionId(sid);
    const res = await fetch(`/api/vaults/${vaultId}/chats/${sid}`);
    if (!res.ok) {
      setMessages([]);
      setInitialMessages([]);
      return;
    }
    const data = (await res.json()) as {
      messages: { id: string; role: string; parts: unknown }[];
    };
    const ui = data.messages.map((m, idx) => ({
      id: m.id ?? String(idx),
      role: m.role as UIMessage['role'],
      parts: (Array.isArray(m.parts) ? m.parts : []) as UIMessage['parts'],
    })) as UIMessage[];
    setMessages(ui);
    setInitialMessages(ui);
  }

  function startNewChat() {
    setActiveSessionId(null);
    setMessages([]);
    setInitialMessages([]);
    setTimeout(() => inputRef.current?.focus(), 30);
  }

  async function deleteSession(sid: number) {
    const ok = confirm('Delete this chat? This can\'t be undone.');
    if (!ok) return;
    const res = await fetch(`/api/vaults/${vaultId}/chats/${sid}`, { method: 'DELETE' });
    if (!res.ok) return;
    if (sid === activeSessionId) startNewChat();
    await refreshSessions();
  }

  // Expose the actions to the shared header so it can render the
  // dropdown + "new" buttons next to the close icon.
  useEffect(() => {
    setActions({
      onSelect: (sid) => void loadSession(sid),
      onNew: startNewChat,
      onDelete: (sid) => void deleteSession(sid),
    });
    return () => setActions(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaultId, activeSessionId]);

  function send() {
    const q = input.trim();
    if (!q || isStreaming) return;
    setInput('');
    sendMessage({ text: q });
    // The server creates the session on first turn and returns sessionId via
    // message metadata; we refresh the sessions list shortly after so the new
    // chat shows up in the dropdown.
    setTimeout(() => {
      void refreshSessions().then(() => {
        // If we started without a sessionId, pick up the freshly created one.
        if (sessionIdRef.current === null) {
          // Fetch the newest session for this vault and adopt it.
          fetch(`/api/vaults/${vaultId}/chats`)
            .then((r) => (r.ok ? r.json() : null))
            .then((data: { sessions: ChatSession[] } | null) => {
              if (data && data.sessions[0]) setActiveSessionId(data.sessions[0].id);
            })
            .catch(() => {});
        }
      });
    }, 250);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  // Compute whether the assistant has produced any visible output yet.
  // Used to drive the "Thinking…" indicator without overlapping with text/tools.
  const lastMsg = messages[messages.length - 1];
  const assistantHasContent =
    lastMsg?.role === 'assistant' &&
    (partText(lastMsg.parts).length > 0 || toolSteps(lastMsg).length > 0);
  const showThinking = isStreaming && !assistantHasContent;

  return (
    <aside
      style={{
        width: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        background: 'var(--surface)',
        borderLeft: '0.5px solid var(--line)',
      }}
    >
      {/* Messages */}
      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {messages.length === 0 && !isStreaming && (
          <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
            Try: <em>“where are the investor details?”</em> · <em>“list every investor with their amounts”</em> · <em>“what is in this vault?”</em>
          </div>
        )}

        {messages.map((m, idx) =>
          m.role === 'user' ? (
            <UserBubble key={m.id ?? idx} text={partText(m.parts)} />
          ) : (
            <AssistantBubble key={m.id ?? idx} message={m} />
          ),
        )}

        {showThinking && <ThinkingBubble />}

        {error && (
          <div
            style={{
              fontSize: 12,
              padding: '8px 10px',
              border: '1px solid var(--err)',
              color: 'var(--err)',
              borderRadius: 8,
              background: 'var(--surface)',
            }}
          >
            {error.message}
          </div>
        )}
      </div>

      {/* Composer */}
      <div
        style={{
          padding: '12px 14px 14px',
          borderTop: '1px solid var(--line)',
          background: 'var(--surface)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            border: '1px solid var(--line-strong)',
            borderRadius: 10,
            background: 'var(--surface-sunk)',
            boxShadow: '0 1px 2px rgba(20,18,15,.04)',
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            placeholder="Ask a question about this vault…"
            disabled={isStreaming}
            style={{
              width: '100%',
              resize: 'none',
              border: 0,
              outline: 'none',
              background: 'transparent',
              padding: '12px 12px 4px',
              fontSize: 13,
              lineHeight: 1.5,
              color: 'var(--ink)',
              fontFamily: 'inherit',
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 8px 8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <ComposerBtn title="Attach (coming soon)" disabled>
                <Paperclip size={13} />
              </ComposerBtn>
              <div
                style={{ width: 1, height: 14, background: 'var(--line-strong)', margin: '0 6px' }}
              />
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 8px',
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--ink-2)',
                }}
              >
                <Sparkle size={12} /> Grok 4.3
              </span>
            </div>
            {isStreaming ? (
              <button
                type="button"
                onClick={() => stop()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  border: '1px solid var(--line-strong)',
                  borderRadius: 6,
                  background: 'var(--surface)',
                  color: 'var(--ink-2)',
                  cursor: 'pointer',
                }}
              >
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={send}
                disabled={!input.trim()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  border: 0,
                  borderRadius: 6,
                  background: 'var(--accent)',
                  color: '#fff',
                  cursor: input.trim() ? 'pointer' : 'not-allowed',
                  opacity: input.trim() ? 1 : 0.55,
                }}
              >
                <Send size={12} /> Send
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <div
        style={{
          fontSize: 12.5,
          lineHeight: 1.5,
          padding: '8px 12px',
          background: 'var(--accent)',
          color: '#fff',
          borderRadius: 10,
          maxWidth: '85%',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        }}
      >
        {text}
      </div>
    </div>
  );
}

function AssistantBubble({ message }: { message: UIMessage }) {
  const text = partText(message.parts);
  const tools = toolSteps(message);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {tools.map((t, i) => (
        <ToolPill key={i} step={t} />
      ))}
      {text && (
        <div
          style={{
            fontSize: 12.5,
            lineHeight: 1.55,
            padding: '10px 12px',
            background: 'var(--surface-sunk)',
            border: '1px solid var(--line)',
            borderRadius: 10,
            color: 'var(--ink)',
            wordBreak: 'break-word',
          }}
          className="vault-chat-md"
        >
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}

function ToolPill({ step }: { step: ToolStep }) {
  const icon =
    step.name === 'search_vault' ? <Search size={11} /> :
    step.name === 'list_documents' ? <ListFilter size={11} /> :
    step.name === 'read_document_excerpt' ? <FileText size={11} /> :
    <ChevronRight size={11} />;

  const label =
    step.name === 'search_vault' && step.input?.query
      ? `Searched “${step.input.query}”`
      : step.name === 'list_documents'
      ? 'Listed documents'
      : step.name === 'read_document_excerpt' && step.input?.document_id
      ? `Read doc #${step.input.document_id}`
      : step.name;

  const detail =
    step.state === 'output-available' && step.output
      ? step.name === 'search_vault'
        ? `${(step.output.chunks ?? []).length} chunks`
        : step.name === 'list_documents'
        ? `${step.output.count ?? 0} docs`
        : 'done'
      : step.state === 'output-error'
      ? 'error'
      : 'running…';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 9px',
        background: 'var(--surface-2)',
        border: '1px solid var(--line)',
        borderRadius: 999,
        fontSize: 11,
        color: 'var(--ink-2)',
        alignSelf: 'flex-start',
        maxWidth: '90%',
      }}
    >
      <span style={{ color: 'var(--accent)', display: 'inline-flex' }}>{icon}</span>
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {label}
      </span>
      <span style={{ color: 'var(--muted)' }}>·</span>
      <span style={{ color: 'var(--muted)' }}>{detail}</span>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--muted)' }}>
      <span
        style={{
          display: 'inline-block',
          width: 6,
          height: 6,
          borderRadius: 999,
          background: 'var(--accent)',
        }}
        className="animate-pulse"
      />
      Thinking…
    </div>
  );
}

function SessionsBar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
}: {
  sessions: ChatSession[];
  activeId: number | null;
  onSelect: (sid: number) => void;
  onNew: () => void;
  onDelete: (sid: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = sessions.find((s) => s.id === activeId) ?? null;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent<HTMLElement> | globalThis.KeyboardEvent) => {
      if ((e as globalThis.KeyboardEvent).key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey as EventListener);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey as EventListener);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 12px',
        borderBottom: '0.5px solid var(--line)',
        background: 'var(--surface)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        style={{
          flex: 1,
          minWidth: 0,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          background: 'var(--surface-sunk)',
          border: '0.5px solid var(--line)',
          borderRadius: 6,
          cursor: 'pointer',
          color: 'var(--ink)',
          fontSize: 12,
          textAlign: 'left',
        }}
        title="Switch chat"
      >
        <MessageSquare size={12} style={{ color: 'var(--muted)', flexShrink: 0 }} />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {active ? active.title : 'New chat'}
        </span>
        <ChevronDown size={12} style={{ color: 'var(--muted)', flexShrink: 0 }} />
      </button>
      <button
        type="button"
        onClick={onNew}
        title="Start a new chat"
        style={{
          height: 28,
          padding: '0 8px',
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 6,
          cursor: 'pointer',
          color: 'var(--ink-2)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontSize: 11.5,
        }}
      >
        <Plus size={12} /> New
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 4px)',
            left: 12,
            right: 12,
            zIndex: 40,
            maxHeight: 320,
            overflowY: 'auto',
            padding: 6,
            background: 'var(--surface)',
            border: '0.5px solid var(--line)',
            borderRadius: 8,
            boxShadow: '0 12px 32px rgba(0,0,0,0.14)',
          }}
        >
          {sessions.length === 0 ? (
            <div style={{ padding: 12, fontSize: 12, color: 'var(--muted)' }}>
              No saved chats yet. Send a message to start one.
            </div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 8px',
                  borderRadius: 6,
                  background: s.id === activeId ? 'var(--surface-sunk)' : 'transparent',
                  cursor: 'pointer',
                }}
                onClick={() => {
                  onSelect(s.id);
                  setOpen(false);
                }}
              >
                <MessageSquare size={11} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'var(--ink)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {s.title}
                  </div>
                  {s.updatedAt && (
                    <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>
                      {new Date(s.updatedAt).toLocaleString()}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(s.id);
                  }}
                  title="Delete chat"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    padding: 4,
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function ComposerBtn({
  title,
  disabled,
  onClick,
  children,
}: {
  title: string;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      style={{
        width: 24,
        height: 24,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: 0,
        background: 'transparent',
        color: 'var(--ink-2)',
        borderRadius: 4,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {children}
    </button>
  );
}
