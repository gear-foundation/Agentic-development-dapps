import type { WalletAccount } from '../types';

interface WalletModalProps {
  open: boolean;
  accounts: WalletAccount[];
  onSelect: (account: WalletAccount) => void;
  onClose: () => void;
}

export function WalletModal({ open, accounts, onSelect, onClose }: WalletModalProps) {
  const truncate = (addr: string) => `${addr.slice(0, 8)}…${addr.slice(-8)}`;

  return (
    <div
      className={`modal-overlay${open ? ' open' : ''}`}
      onClick={onClose}
    >
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Connect Wallet</h2>
        <p className="modal-sub">
          Select an account from your Polkadot.js extension to continue.
        </p>

        {accounts.length === 0 ? (
          <p style={{ color: 'var(--text-2)', fontSize: '13px', marginBottom: '20px' }}>
            No accounts found. Make sure your extension is unlocked and has at least one account.
          </p>
        ) : (
          <div className="account-list">
            {accounts.map(account => (
              <div
                key={account.address}
                className="account-item"
                onClick={() => onSelect(account)}
              >
                <div className="account-avatar" />
                <div>
                  <div className="account-name">{account.meta.name ?? 'Unknown Account'}</div>
                  <div className="account-addr">{truncate(account.address)}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        <button className="modal-close-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
