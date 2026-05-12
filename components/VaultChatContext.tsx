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

type Ctx = {
  target: VaultChatTarget;
  isOpen: boolean;
  open: (t: { vaultId: number; vaultName: string }) => void;
  close: () => void;
  toggle: (t: { vaultId: number; vaultName: string }) => void;
};

const VaultChatCtx = createContext<Ctx | null>(null);

export function VaultChatProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<VaultChatTarget>(null);

  const open = useCallback((t: { vaultId: number; vaultName: string }) => {
    setTarget(t);
  }, []);
  const close = useCallback(() => setTarget(null), []);
  const toggle = useCallback((t: { vaultId: number; vaultName: string }) => {
    setTarget((cur) => (cur?.vaultId === t.vaultId ? null : t));
  }, []);

  const value = useMemo<Ctx>(
    () => ({ target, isOpen: target !== null, open, close, toggle }),
    [target, open, close, toggle],
  );

  return <VaultChatCtx.Provider value={value}>{children}</VaultChatCtx.Provider>;
}

export function useVaultChat(): Ctx {
  const ctx = useContext(VaultChatCtx);
  if (!ctx) throw new Error('useVaultChat must be used inside <VaultChatProvider>');
  return ctx;
}
