import type { WalletAccount } from '../types';

interface TopBarProps {
  currentBlock: number;
  account: WalletAccount | null;
  onConnectClick: () => void;
}

export function TopBar({ currentBlock, account, onConnectClick }: TopBarProps) {
  const truncate = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-6)}`;

  return (
    <header className="topbar">
      <div className="logo">
        <span className="logo-mark">
          Block <span>Reminder</span> Board
        </span>
        <span className="logo-sub">Vara Network</span>
      </div>

      <div className="topbar-right">
        <div className="block-ticker">
          <span className="pulse-dot" />
          <span className="block-ticker-label">Block</span>
          <span className="block-ticker-value">
            {currentBlock > 0 ? currentBlock.toLocaleString() : '—'}
          </span>
        </div>

        {account ? (
          <div
            className="wallet-address"
            onClick={onConnectClick}
            title="Click to disconnect"
          >
            <span className="dot" />
            {account.meta.name
              ? `${account.meta.name} · ${truncate(account.address)}`
              : truncate(account.address)
            }
          </div>
        ) : (
          <button className="wallet-btn" onClick={onConnectClick}>
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="7" width="20" height="14" rx="2"/>
              <path d="M16 11a2 2 0 0 1 0 4"/>
              <path d="M6 7V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2"/>
            </svg>
            Connect Wallet
          </button>
        )}
      </div>
    </header>
  );
}
