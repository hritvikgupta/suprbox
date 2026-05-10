import { getDb } from '@/lib/db';
import { permissions, vaults } from '@/lib/db/schema';
import { getCurrentUser } from '@/lib/auth/session';
import { eq } from 'drizzle-orm';

export default async function PermissionsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const userVaults = await getDb().select().from(vaults).where(eq(vaults.userId, user.id)).all();
  const userPerms = await getDb().select().from(permissions).where(eq(permissions.userId, user.id)).all();

  const vaultNames = Object.fromEntries(userVaults.map((v) => [v.id, v.name]));
  const permCols = userVaults.map((v) => v.name);

  return (
    <div className="p-4">
      <div className="text-[11px] font-semibold uppercase tracking-wider mb-4" style={{ color: 'var(--muted-2)' }}>Permissions</div>
      <div className="rounded overflow-auto" style={{ background: 'var(--surface)', border: '0.5px solid var(--line)', borderRadius: 'var(--radius)' }}>
        <table className="w-full text-[12.5px]" style={{ tableLayout: 'fixed' }}>
          <thead>
            <tr style={{ background: 'var(--surface-sunk)' }}>
              <th className="text-left font-medium text-[11px] py-2 px-4" style={{ color: 'var(--muted)', width: '160px' }}>API key</th>
              {permCols.map((c) => (
                <th key={c} className="text-center font-medium text-[11px] py-2 px-2" style={{ color: 'var(--muted)' }}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {userPerms.map((row) => (
              <tr key={row.id} style={{ borderTop: '0.5px solid var(--line)' }}>
                <td className="py-2 px-4 font-medium font-mono text-[11px]">{row.key}</td>
                {permCols.map((col) => {
                  const vaultId = userVaults.find((v) => v.name === col)?.id;
                  const hasAccess = vaultId === row.vaultId;
                  return (
                    <td key={col} className="text-center py-2 px-2">
                      {hasAccess ? (
                        <span className={`chip ${row.level === 'RW' ? 'chip-ok' : 'chip-info'}`}>{row.level === 'RW' ? 'RW' : 'R'}</span>
                      ) : (
                        <span className="text-[11px]" style={{ color: 'var(--muted-2)' }}>—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex gap-3 py-2 px-4 text-[11px]" style={{ color: 'var(--muted-2)', borderTop: '0.5px solid var(--line)' }}>
          <span className="chip chip-info">R = Read only</span>
          <span className="chip chip-ok">RW = Read & Write</span>
          <span style={{ color: 'var(--muted-2)' }}>— = No access</span>
        </div>
      </div>
    </div>
  );
}
