import { useState, useCallback } from 'react';
import './index.css';
import type { ReminderInfo, WalletAccount, ToastEntry } from './types';
import { PROGRAM_ID, RPC_URL } from './env';
import { useBlockNumber } from './hooks/useBlockNumber';
import { useWallet }      from './hooks/useWallet';
import { useReminders }   from './hooks/useReminders';
import { TopBar }         from './components/TopBar';
import { ScheduleForm }   from './components/ScheduleForm';
import { ReminderList }   from './components/ReminderList';
import { WalletModal }    from './components/WalletModal';
import { TxOverlay }      from './components/TxOverlay';
import { Toast }          from './components/Toast';
import { Footer }         from './components/Footer';

type Filter = 'all' | 'active' | 'triggered' | 'canceled';

let _toastCounter = 0;

export function App() {
  const [currentBlock,     setCurrentBlock]     = useState(0);
  const [accounts,         setAccounts]         = useState<WalletAccount[]>([]);
  const [account,          setAccount]          = useState<WalletAccount | null>(null);
  const [reminders,        setReminders]        = useState<ReminderInfo[]>([]);
  const [remindersLoading, setRemindersLoading] = useState(false);
  const [filter,           setFilter]           = useState<Filter>('all');
  const [txOverlay,        setTxOverlay]        = useState<string | null>(null);
  const [toasts,           setToasts]           = useState<ToastEntry[]>([]);
  const [walletModalOpen,  setWalletModalOpen]  = useState(false);

  const addToast = useCallback((type: ToastEntry['type'], message: string) => {
    setToasts(prev => [...prev, { id: ++_toastCounter, type, message }]);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useBlockNumber(setCurrentBlock);

  const { connectWallet, disconnect } = useWallet(
    setAccounts,
    setAccount,
    setWalletModalOpen,
    setReminders,
    addToast,
  );

  const {
    schedule, cancel, triggerManually, remove, removeBatch,
    cancelingId, triggeringId, removingId, batchRemoving,
  } = useReminders(
    account,
    reminders,
    setReminders,
    setRemindersLoading,
    setTxOverlay,
    addToast,
  );

  const handleConnectClick = () => {
    if (account) {
      disconnect();
    } else {
      connectWallet();
    }
  };

  const handleSelectAccount = (selected: WalletAccount) => {
    setAccount(selected);
    setWalletModalOpen(false);
  };

  return (
    <div className="app">
      <TopBar
        currentBlock={currentBlock}
        account={account}
        onConnectClick={handleConnectClick}
      />

      <main className="main">
        <ScheduleForm
          account={account}
          onSchedule={schedule}
          disabled={txOverlay !== null}
        />

        <ReminderList
          reminders={reminders}
          loading={remindersLoading}
          currentBlock={currentBlock}
          filter={filter}
          onFilter={setFilter}
          onCancel={cancel}
          onTrigger={triggerManually}
          onRemove={remove}
          onRemoveBatch={removeBatch}
          cancelingId={cancelingId}
          triggeringId={triggeringId}
          removingId={removingId}
          batchRemoving={batchRemoving}
          txBusy={txOverlay !== null}
        />
      </main>

      <Footer programId={PROGRAM_ID} rpcUrl={RPC_URL} />

      <WalletModal
        open={walletModalOpen}
        accounts={accounts}
        onSelect={handleSelectAccount}
        onClose={() => setWalletModalOpen(false)}
      />

      <TxOverlay message={txOverlay} />

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
