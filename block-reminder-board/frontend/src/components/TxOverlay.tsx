interface TxOverlayProps {
  message: string | null;
}

export function TxOverlay({ message }: TxOverlayProps) {
  return (
    <div className={`tx-overlay${message ? ' show' : ''}`}>
      <div className="tx-spinner" />
      <p className="tx-label">{message}</p>
      <p className="tx-sub">Waiting for block inclusion…</p>
    </div>
  );
}
