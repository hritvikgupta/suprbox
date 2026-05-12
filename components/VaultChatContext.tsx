'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type VaultChatTarget = { vaultId: number; vaultName: string } | null;

export type ChatSession = {
  id: number;
  title: string;
  createdAt: string | null;
  updatedAt: string | null;
};

export type SessionActions = {
  onSelect: (sid: number) => void;
  onNew: () => void;
  onDelete: (sid: number) => void;
};

type Ctx = {
  target: VaultChatTarget;
  isOpen: boolean;
  open: (t: { vaultId: number; vaultName: string }) => void;
  close: () => void;
  toggle: (t: { vaultId: number; vaultName: string }) => void;

  // Session state surfaced by the active panel so the header can render the dropdown.
  sessions: ChatSession[];
  activeSessionId: number | null;
  setSessions: (s: ChatSession[]) => void;
  setActiveSessionId: (id: number | null) => void;

  // Action handlers registered by the panel.
  actions: SessionActions | null;
  setActions: (a: SessionActions | null) => void;
};

const VaultChatCtx = createContext<Ctx | null>(null);

export function VaultChatProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<VaultChatTarget>(null);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [actions, setActions] = useState<SessionActions | null>(null);

  const open = useCallback((t: { vaultId: number; vaultName: string }) => {
    setTarget(t);
  }, []);
  const close = useCallback(() => setTarget(null), []);
  const toggle = useCallback((t: { vaultId: number; vaultName: string }) => {
    setTarget((cur) => (cur?.vaultId === t.vaultId ? null : t));
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      target,
      isOpen: target !== null,
      open,
      close,
      toggle,
      sessions,
      activeSessionId,
      setSessions,
      setActiveSessionId,
      actions,
      setActions,
    }),
    [target, open, close, toggle, sessions, activeSessionId, actions],
  );

  return <VaultChatCtx.Provider value={value}>{children}</VaultChatCtx.Provider>;
}

export function useVaultChat(): Ctx {
  const ctx = useContext(VaultChatCtx);
  if (!ctx) throw new Error('useVaultChat must be used inside <VaultChatProvider>');
  return ctx;
}
