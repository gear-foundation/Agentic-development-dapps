import { useEffect, useRef, useState } from 'react';
import {
  listMyReminders, scheduleReminder, cancelReminder,
  triggerMyReminder, removeReminder, removeBatchReminders,
} from '../api/gear';
import { playReminderSound } from '../utils/sound';
import type { ReminderInfo, WalletAccount, ToastEntry } from '../types';

export interface UseRemindersResult {
  refresh:         () => Promise<void>;
  schedule:        (title: string, afterBlocks: number) => Promise<void>;
  cancel:          (id: bigint) => Promise<void>;
  triggerManually: (id: bigint) => Promise<void>;
  remove:          (id: bigint) => Promise<void>;
  removeBatch:     (ids: bigint[]) => Promise<void>;
  cancelingId:     bigint | null;
  triggeringId:    bigint | null;
  removingId:      bigint | null;
  batchRemoving:   boolean;
}

export function useReminders(
  account: WalletAccount | null,
  reminders: ReminderInfo[],
  setReminders: (r: ReminderInfo[]) => void,
  setRemindersLoading: (v: boolean) => void,
  setTxOverlay: (msg: string | null) => void,
  addToast: (type: ToastEntry['type'], message: string) => void,
): UseRemindersResult {
  const [cancelingId,   setCancelingId]   = useState<bigint | null>(null);
  const [triggeringId,  setTriggeringId]  = useState<bigint | null>(null);
  const [removingId,    setRemovingId]    = useState<bigint | null>(null);
  const [batchRemoving, setBatchRemoving] = useState(false);

  const remindersRef = useRef(reminders);
  useEffect(() => { remindersRef.current = reminders; }, [reminders]);

  const refresh = async (): Promise<void> => {
    if (!account) return;
    try {
      const result = await listMyReminders(account.address);
      setReminders(result);
    } catch {
      addToast('error', 'Failed to refresh reminders.');
    }
  };

  useEffect(() => {
    if (!account) return;
    setRemindersLoading(true);
    listMyReminders(account.address)
      .then(r => setReminders(r))
      .catch(() => addToast('error', 'Failed to load reminders.'))
      .finally(() => setRemindersLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.address]);

  useEffect(() => {
    if (!account) return;
    const id = setInterval(() => {
      if (!remindersRef.current.some(r => r.status === 'Active')) return;
      listMyReminders(account.address)
        .then(fresh => {
          const prev = remindersRef.current;
          fresh.forEach(r => {
            if (r.status === 'Triggered') {
              const was = prev.find(p => p.id.toString() === r.id.toString());
              if (was && was.status === 'Active') {
                playReminderSound();
                addToast('success', `Reminder fired: "${r.title}"`);
              }
            }
          });
          setReminders(fresh);
        })
        .catch(() => { /* silent background poll */ });
    }, 6000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.address]);

  const handleTxError = (err: unknown) => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Cancelled') || msg.includes('1010') || msg.includes('cancel')) {
      addToast('info', 'Transaction canceled.');
    } else {
      addToast('error', `Transaction failed: ${msg}`);
    }
  };

  const schedule = async (title: string, afterBlocks: number): Promise<void> => {
    if (!account) return;
    setTxOverlay('Scheduling reminder…');
    try {
      await scheduleReminder(account.address, title, afterBlocks);
      await refresh();
      addToast('success', 'Reminder scheduled on-chain.');
    } catch (err: unknown) { handleTxError(err); }
    finally { setTxOverlay(null); }
  };

  const cancel = async (id: bigint): Promise<void> => {
    if (!account) return;
    setCancelingId(id);
    setTxOverlay('Canceling reminder…');
    try {
      await cancelReminder(account.address, id);
      await refresh();
      addToast('info', 'Reminder canceled.');
    } catch (err: unknown) { handleTxError(err); }
    finally { setCancelingId(null); setTxOverlay(null); }
  };

  const triggerManually = async (id: bigint): Promise<void> => {
    if (!account) return;
    setTriggeringId(id);
    setTxOverlay('Triggering reminder…');
    try {
      await triggerMyReminder(account.address, id);
      await refresh();
      playReminderSound();
      addToast('success', 'Reminder triggered.');
    } catch (err: unknown) { handleTxError(err); }
    finally { setTriggeringId(null); setTxOverlay(null); }
  };

  const remove = async (id: bigint): Promise<void> => {
    if (!account) return;
    setRemovingId(id);
    setTxOverlay('Removing reminder…');
    try {
      await removeReminder(account.address, id);
      await refresh();
      addToast('info', 'Reminder removed.');
    } catch (err: unknown) { handleTxError(err); }
    finally { setRemovingId(null); setTxOverlay(null); }
  };

  const removeBatch = async (ids: bigint[]): Promise<void> => {
    if (!account || ids.length === 0) return;
    setBatchRemoving(true);
    setTxOverlay(`Removing ${ids.length} reminder${ids.length > 1 ? 's' : ''}…`);
    try {
      await removeBatchReminders(account.address, ids);
      await refresh();
      addToast('info', `${ids.length} reminder${ids.length > 1 ? 's' : ''} removed.`);
    } catch (err: unknown) { handleTxError(err); }
    finally { setBatchRemoving(false); setTxOverlay(null); }
  };

  return {
    refresh, schedule, cancel, triggerManually, remove, removeBatch,
    cancelingId, triggeringId, removingId, batchRemoving,
  };
}
