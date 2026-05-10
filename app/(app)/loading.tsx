export default function Loading() {
  return (
    <div className="p-4">
      <div className="grid grid-cols-4 gap-3 mb-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4"
            style={{
              background: 'var(--surface)',
              border: '0.5px solid var(--line)',
              borderRadius: 'var(--radius)',
              minHeight: 92,
            }}
          >
            <div style={{ height: 10, width: '50%', background: 'var(--surface-sunk)', borderRadius: 4, marginBottom: 10 }} />
            <div style={{ height: 22, width: '35%', background: 'var(--surface-sunk)', borderRadius: 4, marginBottom: 8 }} />
            <div style={{ height: 10, width: '60%', background: 'var(--surface-sunk)', borderRadius: 4 }} />
          </div>
        ))}
      </div>
      <div
        className="rounded"
        style={{
          background: 'var(--surface)',
          border: '0.5px solid var(--line)',
          borderRadius: 'var(--radius)',
          minHeight: 240,
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="px-4 py-3" style={{ borderBottom: '0.5px solid var(--line)' }}>
            <div style={{ height: 10, width: '40%', background: 'var(--surface-sunk)', borderRadius: 4, marginBottom: 8 }} />
            <div style={{ height: 9, width: '70%', background: 'var(--surface-sunk)', borderRadius: 4 }} />
          </div>
        ))}
      </div>
    </div>
  );
}
