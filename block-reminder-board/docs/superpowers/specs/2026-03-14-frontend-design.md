# Block Reminder Board — Frontend Design Spec

## Summary

React + Vite + TypeScript SPA at `block-reminder-board/frontend/`. Connects to a deployed Vara Network program via `sails-js` (typed IDL client) + `@gear-js/api` (low-level WebSocket). Wallet via raw `@polkadot/extension-dapp`. Design pixel-matches the approved HTML mockup. Mobile-first CSS, Capacitor-ready architecture.

---

## Stack

| Concern | Choice | Reason |
|---|---|---|
| Framework | React 18 + Vite + TypeScript | Fast dev, Capacitor compatible, established ecosystem |
| Blockchain | `sails-js` + `sails-js-parser` + `@gear-js/api` | Typed IDL interaction; low-level API for subscriptions and gas calc |
| Wallet | `@polkadot/extension-dapp` | Raw control over wallet UI; no opinionated component lock-in; easy Capacitor swap |
| State | React `useState` / `useRef` in `App.tsx` | App is small; no external store needed |
| Styling | Plain CSS (`index.css`) | Exact design-token match from mockup; no CSS-in-JS overhead |

---

## Environment Variables

Configured in `.env` / `.env.example`, read via `src/env.ts`:

```
VITE_PROGRAM_ID=0x345436e58596837b6c21870650ce06e7cd99dbda025f5257fe52f962afd1a324
VITE_RPC_URL=wss://testnet.vara.network
```

---

## File Structure

```
block-reminder-board/frontend/
├── .env
├── .env.example
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
├── public/
│   └── idl/
│       └── block-reminder-board.idl   # copied from ../target/
└── src/
    ├── main.tsx
    ├── App.tsx                 # root: holds all state, renders layout
    ├── env.ts                  # typed VITE_* accessors
    ├── idl.ts                  # IDL string constant
    ├── types.ts                # ReminderInfo, WalletAccount, ToastEntry
    ├── index.css               # all CSS from mockup (design tokens → components)
    ├── api/
    │   └── gear.ts             # singleton GearApi + Sails; exported async fns
    ├── hooks/
    │   ├── useBlockNumber.ts   # subscribeNewHeads → currentBlock: number
    │   ├── useWallet.ts        # web3Enable + web3Accounts + selectedAccount state
    │   └── useReminders.ts     # listMyReminders + schedule + cancel + polling
    └── components/
        ├── TopBar.tsx
        ├── ScheduleForm.tsx
        ├── ReminderList.tsx
        ├── ReminderCard.tsx
        ├── WalletModal.tsx
        ├── TxOverlay.tsx
        ├── Toast.tsx
        └── Footer.tsx
```

---

## TypeScript Types (`src/types.ts`)

```ts
// u64 fields from sails-js are decoded as bigint
export interface ReminderInfo {
  id: bigint;
  title: string;
  trigger_block: number;   // u32 fits in number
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
```

`id` is `bigint` throughout (sails-js decodes `u64` as `bigint`). It is passed as `bigint` directly to `CancelReminder` — no `BigInt(...)` conversion needed at call sites.

---

## Architecture

### `api/gear.ts` — Blockchain Adapter (singleton)

Lazy-initializes `GearApi` and `Sails` on first call. Exposes pure async functions that components and hooks call:

```ts
initApi()                                          → Promise<GearApi>
initSails()                                        → Promise<Sails>
listMyReminders(addr: string)                      → Promise<ReminderInfo[]>
scheduleReminder(addr: string, title: string, afterBlocks: number) → Promise<void>
cancelReminder(addr: string, reminderId: bigint)   → Promise<void>
```

`signer` is **not** an explicit parameter — it is obtained lazily inside each function via `web3FromAddress(addr).signer`. Callers pass only the account address.

`afterBlocks` is typed as `number`. Sails-js accepts a JS `number` for `u32` parameters as long as the value fits the range. `ScheduleForm` validates input ≥ 1 and ≤ 2,147,483,647 (safe upper bound).

The `u64` id returned by `ScheduleReminder` on-chain is not captured or surfaced in the UI — the subsequent `refresh()` call fetches the updated reminder list. The return value is intentionally discarded.

Sails initialization pattern:
```ts
const parser = await SailsIdlParser.new();
const sails = new Sails(parser);
sails.setApi(api);
sails.setProgramId(PROGRAM_ID);
sails.parseIdl(IDL);
```

**Signer acquisition.** The `@polkadot/extension-dapp` package provides `web3FromAddress(address)` which returns an injected extension with a `signer`. This is called inside `gear.ts` functions — the caller only passes `address`:

```ts
import { web3FromAddress } from '@polkadot/extension-dapp';

// inside scheduleReminder / cancelReminder:
const injected = await web3FromAddress(address);
const signer = injected.signer;
```

`WalletAccount` stores only `address` and `meta.name`; the signer is fetched lazily per-transaction.

**IDL loading.** `src/idl.ts` exports the IDL as a raw string constant — the IDL file contents are copy-pasted as a TypeScript template literal. This avoids Vite `?raw` plugin config and works at build time with no fetch:

```ts
export const IDL = `
type ReminderInfo = struct { ... };
// full IDL contents
`;
```

Query pattern (origin passed as options object):
```ts
await sails.services.ReminderBoard.queries.ListMyReminders({ origin: address });
```

Transaction pattern (ScheduleReminder):
```ts
const tx = sails.services.ReminderBoard.functions
  .ScheduleReminder(title, afterBlocks)
  .withAccount(address, { signer });
const gasInfo = await tx.calculateGas();
tx.withGas(gasInfo.min_limit + TRIGGER_GAS_RESERVE); // +5 GGAS for delayed msg
await tx.signAndSend();
// wait ~1 block (~3s) before refresh() to allow state to settle on-chain
await new Promise(resolve => setTimeout(resolve, 3000));
```

Transaction pattern (CancelReminder):
```ts
const tx = sails.services.ReminderBoard.functions
  .CancelReminder(reminderId)           // reminderId is already bigint (u64)
  .withAccount(address, { signer });
const gasInfo = await tx.calculateGas();
tx.withGas(gasInfo.min_limit + CANCEL_GAS_RESERVE); // apply ceiling after gas calc
await tx.signAndSend();
await new Promise(resolve => setTimeout(resolve, 3000));
```

**`signAndSend` finality note.** In Vara, `signAndSend` resolves after block inclusion. The program reply (and state update) is processed in the same block. A 3-second wait before `refresh()` is sufficient to ensure `ListMyReminders` returns updated state.

Gas constants:
- `TRIGGER_GAS_RESERVE = 5_000_000_000n` — added on top of `calculateGas()` result for `ScheduleReminder`; covers the overhead inside the program of enqueuing the delayed self-message (the internal `send_bytes_with_gas_delayed` call), not the execution of `TriggerReminder` itself
- `CANCEL_GAS_RESERVE = 2_000_000_000n` — buffer added on top of `calculateGas()` result for `CancelReminder`

**`TriggerReminder` is intentionally excluded from the frontend.** The IDL exposes it, but the program's source guard panics if the caller is not the program itself. It is invoked exclusively via the delayed self-message mechanism. No button, form, or `gear.ts` function is needed.

**Events vs. polling — design decision.** The IDL declares `ReminderScheduled`, `ReminderTriggered`, and `ReminderCanceled` events. This frontend uses **polling only** (6-second interval via `useReminders`). Reasons: simpler lifecycle, no risk of missed events across reconnects, and the app is small enough that polling cost is negligible. Sails-js event subscriptions are not used.

### `App.tsx` — Root State

```ts
const [currentBlock, setCurrentBlock] = useState(0);
const [accounts, setAccounts]         = useState<WalletAccount[]>([]);
const [account, setAccount]           = useState<WalletAccount | null>(null);
const [reminders, setReminders]       = useState<ReminderInfo[]>([]);
const [remindersLoading, setRemindersLoading] = useState(false); // true during initial fetch
const [filter, setFilter]             = useState<'all'|'active'|'triggered'|'canceled'>('all');
const [txOverlay, setTxOverlay]       = useState<string | null>(null); // null = hidden
const [toasts, setToasts]             = useState<ToastEntry[]>([]);
const [walletModalOpen, setWalletModalOpen] = useState(false);
```

`remindersLoading` is set to `true` before the first `refresh()` call after account connect, and to `false` once the result resolves. `ReminderList` renders a simple "Loading…" text while true. Subsequent polling refreshes do not toggle this flag (background update).

### `hooks/useBlockNumber.ts`

- On mount: calls `initApi()`, then `api.rpc.chain.subscribeNewHeads`
- Unsubscribes on unmount via returned cleanup
- Updates `currentBlock` in App

### `hooks/useWallet.ts`

```ts
connectWallet()   // web3Enable → web3Accounts → setAccounts
selectAccount(a)  // setAccount, close modal, trigger refreshReminders
disconnect()      // setAccount(null), setReminders([])
```

### `hooks/useReminders.ts`

The hook receives callbacks from `App.tsx` so that `App` retains ownership of `reminders`, `txOverlay`, and `toasts` state:

```ts
// Hook signature
function useReminders(
  account: WalletAccount | null,
  setReminders: (r: ReminderInfo[]) => void,
  setTxOverlay: (msg: string | null) => void,
  addToast: (type: 'success'|'error'|'info', message: string) => void,
): {
  refresh: () => Promise<void>;
  schedule: (title: string, afterBlocks: number) => Promise<void>;
  cancel: (id: bigint) => Promise<void>;
  cancelingId: bigint | null;
}
```

- `refresh()` — calls `listMyReminders(account.address)` → invokes `setReminders`
- `schedule(title, afterBlocks)` — calls `setTxOverlay('Scheduling…')` → `scheduleReminder` → `refresh()` → `addToast('success'…)` on success; `addToast('error'…)` on failure
- `cancel(id)` — calls `setTxOverlay('Canceling…')` → `cancelReminder` → `refresh()` → `addToast` accordingly; `cancelingId` tracks the in-flight id

Polling: `useEffect` sets up a 6-second interval when `account` is set AND any reminders are `Active`. Interval cleared when no active reminders remain or account disconnects. **This is intentional** — once all reminders reach a terminal state (`Triggered` or `Canceled`), no further background polling is needed. If the user wants to see the latest state after polling stops, a manual page refresh or reconnect will trigger `refresh()` again.

---

## Components

| Component | Props | Responsibility |
|---|---|---|
| `TopBar` | `currentBlock, account, onConnectClick` | Logo, block ticker, wallet button |
| `ScheduleForm` | `account, onSchedule, disabled` | Form, slider, presets, manual input. `disabled = txOverlay !== null` |
| `ReminderList` | `reminders, loading, currentBlock, filter, onFilter, onCancel, cancelingId` | Stats chips, filter tabs, list. `loading` shows "Loading…" text |
| `ReminderCard` | `reminder, currentBlock, onCancel, canceling` | Card with blocks-left counter, status badge, cancel btn |
| `WalletModal` | `open, accounts, onSelect, onClose` | Account list overlay |
| `TxOverlay` | `message: string \| null` | Full-screen spinner while tx in-flight; hidden when `null` |
| `Toast` | `toasts, onRemove` | Toast container + individual toasts with auto-dismiss |
| `Footer` | `programId, rpcUrl` | Links to explorer, Vara, Gear |

### Progress Bar Calculation (`ReminderCard`)

The API returns only `trigger_block`; the scheduled-at block is not stored on-chain. `ReminderCard` shows `blocksLeft = Math.max(0, triggerBlock - currentBlock)` and derives an approximate time as `~${Math.round(blocksLeft * 3 / 60)} min` (Vara produces ~1 block per 3 s). No percentage bar is rendered — it cannot be computed without the original `afterBlocks` value.

---

## Data Flow

```
App mounts
  → useBlockNumber: subscribe → currentBlock updates every ~3s
  → account connects → useReminders: refresh() called
      → listMyReminders → reminders state updated
  → polling: every 6s refresh() if any Active

User submits form
  → ScheduleForm.onSchedule(title, blocks)
  → App: setTxOverlay('Scheduling…')
  → gear.scheduleReminder(…)
  → on success: setTxOverlay(null), addToast('success'), refresh()
  → on error: setTxOverlay(null), addToast('error', err.message)

User clicks Cancel
  → ReminderCard.onCancel(id)
  → App: setTxOverlay('Canceling…')
  → gear.cancelReminder(…)
  → on success: setTxOverlay(null), addToast('info'), refresh()
```

---

## Error Handling

- `web3Enable` returns empty array → toast: "No extensions found. Install Polkadot.js extension."
- `GearApi.create` fails → toast: "Cannot connect to Vara Network. Check RPC URL."
- Transaction rejected by user → toast: "Transaction canceled."
- Transaction fails on-chain → toast: "Transaction failed: {error message}"
- `listMyReminders` fails → reminders stay as previous; toast: "Failed to refresh reminders."

---

## Mobile Responsiveness

CSS breakpoint at `max-width: 900px`:
- Two-column layout → single column stack
- Left panel loses `border-right`, gains `border-bottom`
- Padding reduced `40px 32px` → `24px 16px`
- Slider and presets are already flex-wrap

---

## Capacitor Readiness

- All blockchain calls isolated in `src/api/gear.ts` — replace with mobile wallet adapter here
- `@polkadot/extension-dapp` is web-only; for Capacitor, swap `useWallet.ts` to use a mobile wallet SDK
- No browser-specific APIs in components (no `window.ethereum`, etc.)
- CSS uses only standard properties — works in WebView

---

## npm Dependencies

```json
{
  "dependencies": {
    "@gear-js/api": "^0.38.2",
    "@polkadot/extension-dapp": "^0.49.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "sails-js": "^0.6.1",
    "sails-js-parser": "^0.6.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.2",
    "typescript": "^5.6.3",
    "vite": "^5.4.10"
  }
}
```
