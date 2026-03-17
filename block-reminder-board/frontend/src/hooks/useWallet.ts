import { web3Enable, web3Accounts } from '@polkadot/extension-dapp';
import type { WalletAccount, ReminderInfo, ToastEntry } from '../types';

export interface UseWalletResult {
  connectWallet: () => Promise<void>;
  disconnect: () => void;
}

export function useWallet(
  setAccounts: (accounts: WalletAccount[]) => void,
  setAccount: (account: WalletAccount | null) => void,
  setWalletModalOpen: (open: boolean) => void,
  setReminders: (r: ReminderInfo[]) => void,
  addToast: (type: ToastEntry['type'], message: string) => void,
): UseWalletResult {
  const connectWallet = async (): Promise<void> => {
    const extensions = await web3Enable('Block Reminder Board');
    if (extensions.length === 0) {
      addToast('error', 'No extensions found. Install Polkadot.js extension.');
      return;
    }
    const raw = await web3Accounts();
    const accounts: WalletAccount[] = raw.map(a => ({
      address: a.address,
      meta: { name: a.meta.name },
    }));
    setAccounts(accounts);
    setWalletModalOpen(true);
  };

  const disconnect = (): void => {
    setAccount(null);
    setReminders([]);
  };

  return { connectWallet, disconnect };
}
