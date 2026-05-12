'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ChevronRight,
  FileText,
  ListFilter,
  MessageSquare,
  Paperclip,
  Search,
  Send,
  Sparkle,
  X,
} from 'lucide-react';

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
  return (
    <div
      style={{
        height: 46,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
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
        >
          {vaultName}
        </div>
      </div>
      <button
        type="button"
        onClick={onClose}
        style={{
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
        }}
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

  const transport = useMemo(
    () => new DefaultChatTransport({ api: `/api/vaults/${vaultId}/ask` }),
    [vaultId],
  );

  const { messages, sendMessage, status, error, stop } = useChat({ transport });
  const isStreaming = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isStreaming]);

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 30);
  }, []);

  function send() {
    const q = input.trim();
    if (!q || isStreaming) return;
    setInput('');
    sendMessage({ text: q });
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
        background: 'var(--bg)',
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
            background: 'var(--surface)',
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
            background: 'var(--surface)',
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
