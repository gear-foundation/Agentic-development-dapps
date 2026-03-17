interface FooterProps {
  programId: string;
  rpcUrl: string;
}

export function Footer({ programId, rpcUrl }: FooterProps) {
  const shortId      = `${programId.slice(0, 10)}…${programId.slice(-8)}`;
  const explorerUrl  = `https://idea.gear-tech.io/programs/${programId}?node=${encodeURIComponent(rpcUrl)}`;

  return (
    <footer className="footer">
      <span>Program: <span style={{ color: 'var(--text-2)' }}>{shortId}</span></span>
      <div className="footer-links">
        <a href={explorerUrl} target="_blank" rel="noreferrer">Explorer ↗</a>
        <a href="https://vara.network" target="_blank" rel="noreferrer">Vara Network ↗</a>
        <a href="https://gear.rs" target="_blank" rel="noreferrer">Gear ↗</a>
      </div>
    </footer>
  );
}
