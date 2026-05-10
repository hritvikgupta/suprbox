export default function Loading() {
  return (
    <div
      className="flex flex-col items-center justify-center"
      style={{ minHeight: 'calc(100vh - 56px)', gap: 14 }}
    >
      <div
        style={{
          color: 'var(--ink)',
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '40px',
          fontWeight: 400,
          letterSpacing: '-0.04em',
          lineHeight: 1,
        }}
      >
        suprbox
      </div>
      <div
        style={{
          fontSize: 11,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: 'var(--muted-2)',
          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
        }}
      >
        loading…
      </div>
    </div>
  );
}
