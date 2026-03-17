// u64 from sails-js decodes as bigint
export interface ReminderInfo {
  id: bigint;
  title: string;
  trigger_block: number;  // u32 fits safely in JS number
  status: 'Active' | 'Triggered' | 'Canceled';
}

export interface WalletAccount {
  address: string;
  meta: { name?: string };
}

export interface ToastEntry {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}
