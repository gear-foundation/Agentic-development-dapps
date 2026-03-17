import { GearApi } from '@gear-js/api';
import { Sails } from 'sails-js';
import { SailsIdlParser } from 'sails-js-parser';
import { web3Enable, web3FromAddress } from '@polkadot/extension-dapp';
import { IDL } from '../idl';
import type { ReminderInfo } from '../types';
import { PROGRAM_ID, RPC_URL } from '../env';

const TRIGGER_GAS_RESERVE        = 5_000_000_000n;
const CANCEL_GAS_RESERVE         = 2_000_000_000n;
const MANUAL_TRIGGER_GAS_RESERVE = 1_000_000_000n;
const REMOVE_GAS_RESERVE         = 1_000_000_000n;

let _api:   GearApi | null = null;
let _sails: Sails   | null = null;

export async function initApi(): Promise<GearApi> {
  if (!_api) {
    _api = await GearApi.create({ providerAddress: RPC_URL });
  }
  return _api;
}

export async function initSails(): Promise<Sails> {
  if (!_sails) {
    const api    = await initApi();
    const parser = await SailsIdlParser.new();
    const s      = new Sails(parser);
    s.setApi(api);
    s.setProgramId(PROGRAM_ID as `0x${string}`);
    s.parseIdl(IDL);
    _sails = s;
  }
  return _sails;
}

export async function getCurrentBlock(): Promise<number> {
  const sails = await initSails();
  // CurrentBlock() uses zero address (no msg::source() in the contract query)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await (sails.services.ReminderBoard.queries.CurrentBlock as any)()
    .call();
  return Number(result);
}

export async function listMyReminders(addr: string): Promise<ReminderInfo[]> {
  const sails = await initSails();
  // ListMyReminders() → QueryBuilder → .withAddress(origin) → .call()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await (sails.services.ReminderBoard.queries.ListMyReminders as any)()
    .withAddress(addr)
    .call();
  return Array.isArray(result) ? (result as ReminderInfo[]) : [];
}

export async function scheduleReminder(
  addr: string,
  title: string,
  afterBlocks: number,
): Promise<void> {
  const sails = await initSails();
  await web3Enable('Block Reminder Board');
  const injected = await web3FromAddress(addr);
  const signer   = injected.signer;

  const tx = sails.services.ReminderBoard.functions
    .ScheduleReminder(title, afterBlocks)
    .withAccount(addr, { signer });
  await tx.calculateGas();
  // gasInfo.min_limit is a codec type; add GGAS reserve for delayed trigger
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minLimit = BigInt((tx as any).gasInfo.min_limit.toString());
  tx.withGas(minLimit + TRIGGER_GAS_RESERVE);
  await tx.signAndSend();
  // Wait one block (~3s) for state to settle before caller calls refresh()
  await new Promise(resolve => setTimeout(resolve, 3000));
}

export async function triggerMyReminder(
  addr: string,
  reminderId: bigint,
): Promise<void> {
  const sails = await initSails();
  await web3Enable('Block Reminder Board');
  const injected = await web3FromAddress(addr);
  const signer   = injected.signer;

  const tx = sails.services.ReminderBoard.functions
    .TriggerMyReminder(reminderId)
    .withAccount(addr, { signer });
  await tx.calculateGas();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minLimit = BigInt((tx as any).gasInfo.min_limit.toString());
  tx.withGas(minLimit + MANUAL_TRIGGER_GAS_RESERVE);
  await tx.signAndSend();
  await new Promise(resolve => setTimeout(resolve, 3000));
}

export async function removeReminder(
  addr: string,
  reminderId: bigint,
): Promise<void> {
  const sails = await initSails();
  await web3Enable('Block Reminder Board');
  const injected = await web3FromAddress(addr);
  const signer   = injected.signer;

  const tx = sails.services.ReminderBoard.functions
    .RemoveReminder(reminderId)
    .withAccount(addr, { signer });
  await tx.calculateGas();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minLimit = BigInt((tx as any).gasInfo.min_limit.toString());
  tx.withGas(minLimit + REMOVE_GAS_RESERVE);
  await tx.signAndSend();
  await new Promise(resolve => setTimeout(resolve, 3000));
}

export async function removeBatchReminders(
  addr: string,
  reminderIds: bigint[],
): Promise<void> {
  const sails = await initSails();
  await web3Enable('Block Reminder Board');
  const injected = await web3FromAddress(addr);
  const signer   = injected.signer;

  const tx = sails.services.ReminderBoard.functions
    .RemoveBatch(reminderIds)
    .withAccount(addr, { signer });
  await tx.calculateGas();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minLimit = BigInt((tx as any).gasInfo.min_limit.toString());
  tx.withGas(minLimit + REMOVE_GAS_RESERVE);
  await tx.signAndSend();
  await new Promise(resolve => setTimeout(resolve, 3000));
}

export async function cancelReminder(
  addr: string,
  reminderId: bigint,
): Promise<void> {
  const sails = await initSails();
  await web3Enable('Block Reminder Board');
  const injected = await web3FromAddress(addr);
  const signer   = injected.signer;

  const tx = sails.services.ReminderBoard.functions
    .CancelReminder(reminderId)
    .withAccount(addr, { signer });
  await tx.calculateGas();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const minLimit = BigInt((tx as any).gasInfo.min_limit.toString());
  tx.withGas(minLimit + CANCEL_GAS_RESERVE);
  await tx.signAndSend();
  await new Promise(resolve => setTimeout(resolve, 3000));
}
