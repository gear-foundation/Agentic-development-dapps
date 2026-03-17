# Block Reminder Board — Frontend Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a React + Vite + TypeScript SPA at `block-reminder-board/frontend/` that connects to the deployed Vara Network Block Reminder Board program and pixel-matches the approved HTML mockup.

**Architecture:** `App.tsx` owns all state; blockchain interaction is isolated in `src/api/gear.ts` (singleton GearApi + Sails instance); three hooks (`useBlockNumber`, `useWallet`, `useReminders`) handle subscriptions and async operations; eight focused components render the UI. No CSS framework — plain CSS with design tokens copied verbatim from the mockup.

**Tech Stack:** React 18, Vite 5, TypeScript 5, sails-js 0.6 + sails-js-parser 0.6, @gear-js/api 0.38, @polkadot/extension-dapp 0.49.

**Spec:** `block-reminder-board/docs/superpowers/specs/2026-03-14-frontend-design.md`
**Mockup:** `block-reminder-board/docs/block-reminder-board-ui.html`
**IDL:** `block-reminder-board/target/block-reminder-board.idl`

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `frontend/package.json` | Create | Project manifest and dependencies |
| `frontend/vite.config.ts` | Create | Vite + React plugin config |
| `frontend/tsconfig.json` | Create | TypeScript strict config |
| `frontend/index.html` | Create | HTML shell + font imports |
| `frontend/.env` | Create | Local env vars (gitignored) |
| `frontend/.env.example` | Create | Environment template |
| `frontend/src/env.ts` | Create | Typed VITE_* accessors |
| `frontend/src/types.ts` | Create | ReminderInfo, WalletAccount, ToastEntry |
| `frontend/src/idl.ts` | Create | IDL string constant |
| `frontend/public/idl/block-reminder-board.idl` | Create | IDL copy for reference |
| `frontend/src/index.css` | Create | All component styles from mockup |
| `frontend/src/api/gear.ts` | Create | Blockchain adapter singleton |
| `frontend/src/hooks/useBlockNumber.ts` | Create | Block subscription hook |
| `frontend/src/hooks/useWallet.ts` | Create | Wallet connect/disconnect hook |
| `frontend/src/hooks/useReminders.ts` | Create | Reminders CRUD + polling hook |
| `frontend/src/components/TopBar.tsx` | Create | Logo + block ticker + wallet button |
| `frontend/src/components/ScheduleForm.tsx` | Create | Reminder scheduling form |
| `frontend/src/components/ReminderCard.tsx` | Create | Single reminder card |
| `frontend/src/components/ReminderList.tsx` | Create | Stats + filter tabs + list |
| `frontend/src/components/WalletModal.tsx` | Create | Account selection modal |
| `frontend/src/components/TxOverlay.tsx` | Create | Full-screen tx spinner |
| `frontend/src/components/Toast.tsx` | Create | Toast notification system |
| `frontend/src/components/Footer.tsx` | Create | Program info + links |
| `frontend/src/App.tsx` | Create | Root state + layout wiring |
| `frontend/src/main.tsx` | Create | React mount point |

---

## Chunk 1: Project Scaffold + Foundation

### Task 1: Directory structure + IDL copy

**Files:**
- Create: `block-reminder-board/frontend/` (directory tree)
- Create: `block-reminder-board/frontend/public/idl/block-reminder-board.idl`

- [ ] **Step 1: Create directories**

```bash
cd "block-reminder-board"
mkdir -p frontend/src/api frontend/src/hooks frontend/src/components frontend/public/idl
```

- [ ] **Step 2: Copy IDL to public**

```bash
cp target/block-reminder-board.idl frontend/public/idl/block-reminder-board.idl
```

---

### Task 2: package.json + vite.config.ts + tsconfig.json + index.html

**Files:**
- Create: `block-reminder-board/frontend/package.json`
- Create: `block-reminder-board/frontend/vite.config.ts`
- Create: `block-reminder-board/frontend/tsconfig.json`
- Create: `block-reminder-board/frontend/index.html`

- [ ] **Step 1: Create `frontend/package.json`**

```json
{
  "name": "block-reminder-board",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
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

- [ ] **Step 2: Create `frontend/vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
```

- [ ] **Step 3: Create `frontend/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- [ ] **Step 4: Create `frontend/index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Block Reminder Board · Vara Network</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=JetBrains+Mono:wght@300;400;500;700&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

---

### Task 3: Environment + types + IDL string

**Files:**
- Create: `block-reminder-board/frontend/.env.example`
- Create: `block-reminder-board/frontend/.env`
- Create: `block-reminder-board/frontend/src/env.ts`
- Create: `block-reminder-board/frontend/src/types.ts`
- Create: `block-reminder-board/frontend/src/idl.ts`

- [ ] **Step 1: Create `frontend/.env.example`**

```
VITE_PROGRAM_ID=0x345436e58596837b6c21870650ce06e7cd99dbda025f5257fe52f962afd1a324
VITE_RPC_URL=wss://testnet.vara.network
```

- [ ] **Step 2: Create `frontend/.env`** (same contents — this file is gitignored)

```
VITE_PROGRAM_ID=0x345436e58596837b6c21870650ce06e7cd99dbda025f5257fe52f962afd1a324
VITE_RPC_URL=wss://testnet.vara.network
```

- [ ] **Step 3: Create `frontend/src/env.ts`**

```ts
/// <reference types="vite/client" />

export const PROGRAM_ID = import.meta.env.VITE_PROGRAM_ID as string;
export const RPC_URL    = import.meta.env.VITE_RPC_URL    as string;

if (!PROGRAM_ID) throw new Error('VITE_PROGRAM_ID is not set');
if (!RPC_URL)    throw new Error('VITE_RPC_URL is not set');
```

- [ ] **Step 4: Create `frontend/src/types.ts`**

```ts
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
```

- [ ] **Step 5: Create `frontend/src/idl.ts`**

Copy the full contents of `block-reminder-board/target/block-reminder-board.idl` as a template literal:

```ts
export const IDL = `
/// Lightweight DTO returned by list queries.
type ReminderInfo = struct {
  id: u64,
  title: str,
  trigger_block: u32,
  status: ReminderStatus,
};

type ReminderStatus = enum {
  Active,
  Triggered,
  Canceled,
};

constructor {
  /// Constructor. \`trigger_gas\` is the gas budget forwarded to each delayed
  /// self-trigger message. Recommended minimum: 5_000_000_000 (5 GGAS).
  New : (trigger_gas: u64);
};

service ReminderBoard {
  /// Cancel an active reminder owned by the caller.
  CancelReminder : (reminder_id: u64) -> null;
  /// Schedule a reminder to fire after \`after_blocks\` blocks.
  /// Returns the new reminder ID.
  ScheduleReminder : (title: str, after_blocks: u32) -> u64;
  /// Internal: called only by the program itself via the delayed self-message.
  TriggerReminder : (reminder_id: u64) -> null;
  /// Return all reminders owned by the caller, in any status.
  query ListMyReminders : () -> vec ReminderInfo;

  events {
    ReminderScheduled: struct {
      id: u64,
      owner: actor_id,
      title: str,
      trigger_block: u32,
    };
    ReminderTriggered: struct {
      id: u64,
      owner: actor_id,
    };
    ReminderCanceled: struct {
      id: u64,
      owner: actor_id,
    };
  }
};
`;
```

- [ ] **Step 6: Install dependencies**

```bash
cd block-reminder-board/frontend
npm install
```

Expected: `node_modules/` created, no errors.

- [ ] **Step 6a: Create `frontend/.gitignore`** (must be done BEFORE the commit step)

```
.env
node_modules/
dist/
```

- [ ] **Step 7: Verify TypeScript stub compiles**

Create a temporary stub `frontend/src/main.tsx`:

```ts
export {};
```

Then run:

```bash
cd block-reminder-board/frontend
npx tsc --noEmit
```

Expected: exits 0 (no errors).

- [ ] **Step 8: Commit scaffold**

```bash
cd block-reminder-board
git add frontend/
git commit -m "feat: scaffold Block Reminder Board frontend (config, types, IDL)"
```

---

## Chunk 2: CSS + API Layer

### Task 4: index.css — complete design system

**Files:**
- Create: `block-reminder-board/frontend/src/index.css`

The full CSS is extracted verbatim from the `<style>` block in `block-reminder-board/docs/block-reminder-board-ui.html` (lines 58–1180). Key additions: `.loading-text` and `.cancel-btn:disabled` which are not in the mockup but required by the React components.

- [ ] **Step 1: Create `frontend/src/index.css`**

```css
/* ─────────────────────────────────────────────────────────────
   DESIGN TOKENS
───────────────────────────────────────────────────────────── */
:root {
  --bg-0:       #080809;
  --bg-1:       #0f0f12;
  --bg-2:       #161619;
  --bg-3:       #1e1e23;
  --bg-4:       #26262d;

  --amber:      #f0a500;
  --amber-dim:  #a87200;
  --amber-glow: rgba(240, 165, 0, 0.12);
  --amber-soft: rgba(240, 165, 0, 0.06);

  --teal:       #00c8b0;
  --teal-dim:   #008c7c;
  --teal-glow:  rgba(0, 200, 176, 0.10);

  --red:        #e05252;
  --red-glow:   rgba(224, 82, 82, 0.10);

  --text-0:     #f5f1ec;
  --text-1:     #cec6bc;
  --text-2:     #9e9488;
  --text-3:     #6b6358;

  --border:     rgba(255, 255, 255, 0.06);
  --border-lit: rgba(240, 165, 0, 0.25);

  --font-display: 'Cormorant Garamond', Georgia, serif;
  --font-mono:    'JetBrains Mono', 'Fira Code', monospace;

  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 14px;

  --transition: 220ms cubic-bezier(0.4, 0, 0.2, 1);
}

/* ─────────────────────────────────────────────────────────────
   RESET & BASE
───────────────────────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html { font-size: 16px; -webkit-font-smoothing: antialiased; }

body {
  background: var(--bg-0);
  color: var(--text-0);
  font-family: var(--font-mono);
  font-size: 15px;
  min-height: 100vh;
  overflow-x: hidden;
}

body::before {
  content: '';
  position: fixed; inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 0;
  opacity: 0.6;
}

body::after {
  content: '';
  position: fixed; inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0,0,0,0.03) 2px,
    rgba(0,0,0,0.03) 4px
  );
  pointer-events: none;
  z-index: 0;
}

/* ─────────────────────────────────────────────────────────────
   LAYOUT
───────────────────────────────────────────────────────────── */
.app {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-rows: auto 1fr auto;
  min-height: 100vh;
}

/* ─────────────────────────────────────────────────────────────
   TOP BAR
───────────────────────────────────────────────────────────── */
.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 32px;
  height: 60px;
  border-bottom: 1px solid var(--border);
  background: rgba(8, 8, 9, 0.85);
  backdrop-filter: blur(12px);
  position: sticky; top: 0;
  z-index: 100;
}

.logo { display: flex; align-items: baseline; gap: 10px; }

.logo-mark {
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 300;
  font-style: italic;
  color: var(--text-0);
  letter-spacing: -0.02em;
}
.logo-mark span { color: var(--amber); }

.logo-sub {
  font-size: 10px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--text-2);
}

.block-ticker {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 14px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}

.block-ticker-label {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-2);
}

.block-ticker-value {
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 13px;
  color: var(--amber);
  min-width: 60px;
  text-align: right;
}

.pulse-dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--teal);
  box-shadow: 0 0 0 0 rgba(0, 200, 176, 0.6);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(0, 200, 176, 0.6); }
  50%       { box-shadow: 0 0 0 5px rgba(0, 200, 176, 0); }
}

.topbar-right { display: flex; align-items: center; gap: 16px; }

.wallet-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  background: transparent;
  border: 1px solid var(--border-lit);
  border-radius: var(--radius-sm);
  color: var(--amber);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition: var(--transition);
}
.wallet-btn:hover { background: var(--amber-glow); border-color: var(--amber); }
.wallet-btn.connected { border-color: var(--teal-dim); color: var(--teal); }
.wallet-btn.connected:hover { background: var(--teal-glow); }
.wallet-btn svg { width: 14px; height: 14px; }

.wallet-address {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 11px;
  color: var(--text-2);
  cursor: pointer;
  transition: var(--transition);
}
.wallet-address:hover { border-color: var(--border-lit); color: var(--text-1); }
.wallet-address .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--teal); }

/* ─────────────────────────────────────────────────────────────
   MAIN CONTENT
───────────────────────────────────────────────────────────── */
.main {
  display: grid;
  grid-template-columns: 380px 1fr;
  gap: 0;
  max-width: 1280px;
  margin: 0 auto;
  width: 100%;
  padding: 40px 32px;
  align-items: start;
}

@media (max-width: 900px) {
  .main { grid-template-columns: 1fr; padding: 24px 16px; }
}

/* ─────────────────────────────────────────────────────────────
   LEFT COLUMN — SCHEDULE PANEL
───────────────────────────────────────────────────────────── */
.panel-left {
  padding-right: 40px;
  border-right: 1px solid var(--border);
}

@media (max-width: 900px) {
  .panel-left {
    padding-right: 0;
    border-right: none;
    border-bottom: 1px solid var(--border);
    padding-bottom: 32px;
    margin-bottom: 32px;
  }
}

.section-heading {
  font-family: var(--font-display);
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--text-2);
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.section-heading::after { content: ''; flex: 1; height: 1px; background: var(--border); }

.display-heading {
  font-family: var(--font-display);
  font-size: 46px;
  font-weight: 300;
  line-height: 1.05;
  letter-spacing: -0.03em;
  color: var(--text-0);
  margin-bottom: 8px;
}
.display-heading em { font-style: italic; color: var(--amber); }

.display-subtext {
  font-size: 14px;
  color: var(--text-2);
  line-height: 1.6;
  margin-bottom: 36px;
  max-width: 300px;
}

/* FORM */
.form { display: flex; flex-direction: column; gap: 22px; }
.form-field { display: flex; flex-direction: column; gap: 8px; }

.form-label {
  font-size: 12px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--text-2);
}

.form-input {
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 11px 14px;
  color: var(--text-0);
  font-family: var(--font-mono);
  font-size: 15px;
  outline: none;
  transition: var(--transition);
  width: 100%;
}
.form-input::placeholder { color: var(--text-3); }
.form-input:focus { border-color: var(--amber-dim); background: var(--bg-3); box-shadow: 0 0 0 3px var(--amber-soft); }
.form-input:disabled { opacity: 0.5; cursor: not-allowed; }

.slider-wrapper { display: flex; flex-direction: column; gap: 12px; }
.slider-display { display: flex; align-items: baseline; gap: 8px; }

.slider-value {
  font-family: var(--font-display);
  font-size: 40px;
  font-weight: 300;
  line-height: 1;
  color: var(--amber);
}
.slider-unit { font-size: 14px; color: var(--text-2); letter-spacing: 0.08em; }
.slider-estimate { font-size: 13px; color: var(--text-2); margin-top: 2px; }
.slider-estimate span { color: var(--teal); }

.form-range {
  -webkit-appearance: none; appearance: none;
  width: 100%; height: 2px;
  background: var(--bg-4);
  border-radius: 2px; outline: none; cursor: pointer;
}
.form-range::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 16px; height: 16px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 10px var(--amber-dim);
  cursor: pointer;
  transition: transform 0.15s;
}
.form-range::-webkit-slider-thumb:hover { transform: scale(1.3); }
.form-range:disabled { opacity: 0.4; cursor: not-allowed; }

.blocks-manual { display: flex; gap: 8px; align-items: center; }
.blocks-manual input[type=number] {
  width: 90px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 8px 10px;
  color: var(--text-0);
  font-family: var(--font-mono);
  font-size: 14px; outline: none;
  transition: var(--transition);
}
.blocks-manual input[type=number]:focus { border-color: var(--amber-dim); background: var(--bg-3); }
.blocks-manual input[type=number]:disabled { opacity: 0.5; cursor: not-allowed; }
.blocks-manual-label { font-size: 13px; color: var(--text-2); }

.presets { display: flex; gap: 6px; flex-wrap: wrap; }
.preset-btn {
  padding: 5px 12px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 12px;
  cursor: pointer;
  transition: var(--transition);
  letter-spacing: 0.04em;
}
.preset-btn:hover { border-color: var(--amber-dim); color: var(--amber); background: var(--amber-soft); }
.preset-btn:disabled { opacity: 0.4; cursor: not-allowed; }

.gas-info {
  display: flex; align-items: center; gap: 8px;
  padding: 11px 14px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 12px; color: var(--text-2);
}
.gas-info svg { color: var(--amber-dim); flex-shrink: 0; }

.submit-btn {
  display: flex; align-items: center; justify-content: center;
  gap: 10px;
  padding: 15px 24px;
  background: var(--amber);
  border: none;
  border-radius: var(--radius-sm);
  color: var(--bg-0);
  font-family: var(--font-mono);
  font-size: 13px; font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
  transition: var(--transition);
  position: relative; overflow: hidden;
}
.submit-btn::after {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(to right, transparent, rgba(255,255,255,0.1), transparent);
  transform: translateX(-100%);
  transition: transform 0.5s ease;
}
.submit-btn:hover { background: #ffc133; box-shadow: 0 0 24px rgba(240, 165, 0, 0.35); }
.submit-btn:hover::after { transform: translateX(100%); }
.submit-btn:disabled { background: var(--bg-3); color: var(--text-3); cursor: not-allowed; box-shadow: none; }
.submit-btn svg { width: 15px; height: 15px; }
.submit-btn.loading svg { animation: spin 1s linear infinite; }

@keyframes spin { to { transform: rotate(360deg); } }

/* ─────────────────────────────────────────────────────────────
   RIGHT COLUMN — REMINDERS LIST
───────────────────────────────────────────────────────────── */
.panel-right { padding-left: 40px; }
@media (max-width: 900px) { .panel-right { padding-left: 0; } }

/* STATS ROW */
.stats-row { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
.stat-chip {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 14px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
}
.stat-count { font-family: var(--font-display); font-size: 24px; font-weight: 300; line-height: 1; }
.stat-count.amber { color: var(--amber); }
.stat-count.teal  { color: var(--teal); }
.stat-count.muted { color: var(--text-2); }
.stat-label { font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--text-2); }

/* FILTER TABS */
.filter-tabs {
  display: flex; gap: 2px;
  margin-bottom: 28px;
  background: var(--bg-2);
  border-radius: var(--radius-sm);
  padding: 3px;
  width: fit-content;
}
.filter-tab {
  padding: 6px 16px;
  background: transparent;
  border: none; border-radius: 3px;
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 12px; letter-spacing: 0.06em;
  cursor: pointer; transition: var(--transition);
}
.filter-tab.active { background: var(--bg-4); color: var(--text-0); }
.filter-tab:hover:not(.active) { color: var(--text-1); }

/* REMINDERS LIST */
.reminders-list { display: flex; flex-direction: column; gap: 12px; }

/* REMINDER CARD */
.reminder-card {
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 12px;
  transition: var(--transition);
  position: relative; overflow: hidden;
  animation: slideIn 0.35s cubic-bezier(0.4, 0, 0.2, 1) both;
}
@keyframes slideIn {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
.reminder-card::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 3px; border-radius: 3px 0 0 3px;
  background: var(--border);
}
.reminder-card.active::before   { background: var(--amber); }
.reminder-card.triggered::before { background: var(--teal); }
.reminder-card.canceled::before  { background: var(--text-3); }

.reminder-card:hover { border-color: rgba(255, 255, 255, 0.1); background: var(--bg-2); }
.reminder-card.active::after {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(135deg, var(--amber-soft) 0%, transparent 60%);
  pointer-events: none;
}

.reminder-body { display: flex; flex-direction: column; gap: 8px; }
.reminder-title {
  font-family: var(--font-display);
  font-size: 20px; font-weight: 300;
  letter-spacing: -0.01em; color: var(--text-0); line-height: 1.2;
}
.reminder-meta { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.reminder-id { font-size: 12px; color: var(--text-3); letter-spacing: 0.06em; }
.reminder-id span { color: var(--text-2); }
.reminder-block-info { display: flex; gap: 14px; font-size: 13px; color: var(--text-2); }
.block-val { color: var(--text-1); font-weight: 500; }
.block-val.amber { color: var(--amber); }

.progress-bar-wrapper { margin-top: 4px; }
.progress-bar-track { height: 2px; background: var(--bg-4); border-radius: 2px; overflow: hidden; }
.progress-bar-fill {
  height: 100%;
  border-radius: 2px;
  background: linear-gradient(to right, var(--amber-dim), var(--amber));
  transition: width 0.8s ease;
}
.progress-label { display: flex; justify-content: space-between; margin-top: 6px; font-size: 12px; color: var(--text-2); }
.progress-label .blocks-left { color: var(--amber); font-weight: 500; }

.status-badge {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 9px; border-radius: 3px;
  font-size: 11px; letter-spacing: 0.1em;
  text-transform: uppercase; font-weight: 500;
}
.status-badge.active    { background: var(--amber-glow); color: var(--amber); border: 1px solid rgba(240,165,0,0.2); }
.status-badge.triggered { background: var(--teal-glow);  color: var(--teal);  border: 1px solid rgba(0,200,176,0.2); }
.status-badge.canceled  { background: transparent; color: var(--text-3); border: 1px solid var(--border); }

.status-dot { width: 5px; height: 5px; border-radius: 50%; flex-shrink: 0; }
.active .status-dot    { background: var(--amber); animation: pulse 1.8s ease-in-out infinite; }
.triggered .status-dot { background: var(--teal); }
.canceled .status-dot  { background: var(--text-3); }

.reminder-actions {
  display: flex; flex-direction: column;
  align-items: flex-end; justify-content: space-between;
}
.cancel-btn {
  display: flex; align-items: center; gap: 6px;
  padding: 7px 13px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 11px; letter-spacing: 0.06em;
  cursor: pointer; transition: var(--transition);
  text-transform: uppercase;
}
.cancel-btn:hover { border-color: var(--red); color: var(--red); background: var(--red-glow); }
.cancel-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.cancel-btn svg { width: 12px; height: 12px; }

.reminder-card.triggered .reminder-title { color: var(--text-1); }
.reminder-card.canceled  .reminder-title { color: var(--text-2); text-decoration: line-through; text-decoration-color: var(--text-3); }

/* EMPTY STATE */
.empty-state {
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  padding: 64px 32px; text-align: center;
  border: 1px dashed var(--border);
  border-radius: var(--radius-lg);
  gap: 12px;
}
.empty-icon {
  width: 56px; height: 56px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%; background: var(--bg-2); color: var(--text-3);
  margin-bottom: 4px;
}
.empty-title { font-family: var(--font-display); font-size: 22px; font-weight: 300; color: var(--text-2); }
.empty-sub { font-size: 11px; color: var(--text-3); max-width: 240px; line-height: 1.6; }

/* LOADING STATE */
.loading-text {
  font-size: 13px;
  color: var(--text-3);
  padding: 32px 0;
  text-align: center;
  letter-spacing: 0.08em;
}

/* ─────────────────────────────────────────────────────────────
   TOAST NOTIFICATIONS
───────────────────────────────────────────────────────────── */
.toast-container {
  position: fixed; bottom: 24px; right: 24px;
  z-index: 999;
  display: flex; flex-direction: column; gap: 8px;
  pointer-events: none;
}
.toast {
  display: flex; align-items: flex-start; gap: 10px;
  padding: 14px 16px;
  background: var(--bg-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  min-width: 280px; max-width: 380px;
  box-shadow: 0 8px 32px rgba(0,0,0,0.4);
  animation: toastIn 0.3s cubic-bezier(0.4, 0, 0.2, 1) both;
  pointer-events: all;
  position: relative; overflow: hidden;
}
.toast::before {
  content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
}
.toast.success::before { background: var(--teal); }
.toast.error::before   { background: var(--red); }
.toast.info::before    { background: var(--amber); }

@keyframes toastIn {
  from { opacity: 0; transform: translateX(24px); }
  to   { opacity: 1; transform: translateX(0); }
}

.toast-icon { flex-shrink: 0; margin-top: 1px; }
.toast.success .toast-icon { color: var(--teal); }
.toast.error   .toast-icon { color: var(--red); }
.toast.info    .toast-icon { color: var(--amber); }

.toast-body { flex: 1; }
.toast-title { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: var(--text-0); margin-bottom: 2px; }
.toast-msg   { font-size: 11px; color: var(--text-2); line-height: 1.5; }

.toast-close { background: none; border: none; color: var(--text-3); cursor: pointer; font-size: 16px; line-height: 1; padding: 0; flex-shrink: 0; }
.toast-close:hover { color: var(--text-1); }

.toast-progress { position: absolute; bottom: 0; left: 0; right: 0; height: 2px; background: var(--border); }
.toast-progress-fill { height: 100%; background: var(--teal); animation: toastProgress 4s linear forwards; }
.toast.error .toast-progress-fill { background: var(--red); }
.toast.info  .toast-progress-fill { background: var(--amber); }

@keyframes toastProgress { from { width: 100%; } to { width: 0%; } }

/* ─────────────────────────────────────────────────────────────
   FOOTER
───────────────────────────────────────────────────────────── */
.footer {
  border-top: 1px solid var(--border);
  padding: 16px 32px;
  display: flex; align-items: center; justify-content: space-between;
  font-size: 10px; color: var(--text-3); letter-spacing: 0.06em;
}
.footer a { color: var(--text-2); text-decoration: none; transition: color var(--transition); }
.footer a:hover { color: var(--amber); }
.footer-links { display: flex; gap: 20px; }

/* ─────────────────────────────────────────────────────────────
   WALLET MODAL
───────────────────────────────────────────────────────────── */
.modal-overlay {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.75);
  backdrop-filter: blur(4px);
  z-index: 200;
  display: flex; align-items: center; justify-content: center;
  opacity: 0; pointer-events: none;
  transition: opacity 0.2s;
}
.modal-overlay.open { opacity: 1; pointer-events: all; }

.modal {
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 32px;
  width: 380px; max-width: calc(100vw - 32px);
  transform: translateY(12px);
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.modal-overlay.open .modal { transform: translateY(0); }

.modal-title { font-family: var(--font-display); font-size: 28px; font-weight: 300; margin-bottom: 6px; letter-spacing: -0.02em; }
.modal-sub { font-size: 11px; color: var(--text-2); margin-bottom: 28px; line-height: 1.6; }

.account-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 20px; }
.account-item {
  display: flex; align-items: center; gap: 12px;
  padding: 12px 14px;
  background: var(--bg-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  cursor: pointer; transition: var(--transition);
}
.account-item:hover { border-color: var(--amber-dim); background: var(--bg-4); }
.account-avatar {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--amber-dim), var(--teal-dim));
  flex-shrink: 0;
}
.account-name { font-size: 13px; color: var(--text-0); }
.account-addr { font-size: 10px; color: var(--text-2); font-family: var(--font-mono); margin-top: 2px; }

.modal-close-btn {
  width: 100%; padding: 10px;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 11px; cursor: pointer; transition: var(--transition);
}
.modal-close-btn:hover { background: var(--bg-3); color: var(--text-0); }

/* ─────────────────────────────────────────────────────────────
   TX PENDING OVERLAY
───────────────────────────────────────────────────────────── */
.tx-overlay {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.6);
  backdrop-filter: blur(4px);
  z-index: 300;
  display: none;
  align-items: center; justify-content: center;
  flex-direction: column; gap: 16px; text-align: center;
}
.tx-overlay.show { display: flex; }
.tx-spinner {
  width: 48px; height: 48px;
  border: 2px solid var(--bg-4);
  border-top-color: var(--amber);
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}
.tx-label { font-family: var(--font-display); font-size: 22px; font-weight: 300; color: var(--text-1); }
.tx-sub   { font-size: 11px; color: var(--text-2); }
```

---

### Task 5: api/gear.ts — blockchain adapter

**Files:**
- Create: `block-reminder-board/frontend/src/api/gear.ts`

- [ ] **Step 1: Create `frontend/src/api/gear.ts`**

```ts
import { GearApi } from '@gear-js/api';
import { Sails } from 'sails-js';
import { SailsIdlParser } from 'sails-js-parser';
import { web3Enable, web3FromAddress } from '@polkadot/extension-dapp';
import { IDL } from '../idl';
import type { ReminderInfo } from '../types';
import { PROGRAM_ID, RPC_URL } from '../env';

const TRIGGER_GAS_RESERVE = 5_000_000_000n;
const CANCEL_GAS_RESERVE  = 2_000_000_000n;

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
    s.setProgramId(PROGRAM_ID);
    s.parseIdl(IDL);
    _sails = s;
  }
  return _sails;
}

export async function listMyReminders(addr: string): Promise<ReminderInfo[]> {
  const sails = await initSails();
  // sails-js query: origin passed as options object { origin: address }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await (sails.services.ReminderBoard.queries.ListMyReminders as any)({ origin: addr });
  return result as ReminderInfo[];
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
  const gasInfo = await tx.calculateGas();
  // gasInfo.min_limit may be a codec type; convert to bigint safely
  tx.withGas(BigInt(gasInfo.min_limit.toString()) + TRIGGER_GAS_RESERVE);
  await tx.signAndSend();
  // Wait one block (~3s) for state to settle before caller calls refresh()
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
  const gasInfo = await tx.calculateGas();
  tx.withGas(BigInt(gasInfo.min_limit.toString()) + CANCEL_GAS_RESERVE);
  await tx.signAndSend();
  await new Promise(resolve => setTimeout(resolve, 3000));
}
```

**Note on query API:** The `{ origin: addr }` options-object form is used with an `any` cast because sails-js v0.6.x TypeScript definitions may not expose the exact query function signature. If the returned type is incorrect, inspect `result` at runtime and cast as needed.

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd block-reminder-board/frontend
npx tsc --noEmit
```

Expected: exits 0. If sails-js type definitions cause errors on the query call, add `// eslint-disable-next-line @typescript-eslint/no-explicit-any` and cast via `as any`.

- [ ] **Step 3: Commit CSS + API**

```bash
cd block-reminder-board
git add frontend/src/index.css frontend/src/api/
git commit -m "feat: add CSS design system and blockchain API adapter"
```

---

## Chunk 3: Hooks

### Task 6: useBlockNumber.ts

**Files:**
- Create: `block-reminder-board/frontend/src/hooks/useBlockNumber.ts`

- [ ] **Step 1: Create `frontend/src/hooks/useBlockNumber.ts`**

```ts
import { useEffect } from 'react';
import { initApi } from '../api/gear';

export function useBlockNumber(setCurrentBlock: (n: number) => void): void {
  useEffect(() => {
    let unsub: (() => void) | undefined;

    initApi()
      .then(api => {
        api.rpc.chain.subscribeNewHeads(header => {
          setCurrentBlock(header.number.toNumber());
        }).then(fn => { unsub = fn; });
      })
      .catch(err => {
        console.error('Failed to connect to Vara Network:', err);
      });

    return () => { unsub?.(); };
  }, [setCurrentBlock]);
}
```

---

### Task 7: useWallet.ts

**Files:**
- Create: `block-reminder-board/frontend/src/hooks/useWallet.ts`

- [ ] **Step 1: Create `frontend/src/hooks/useWallet.ts`**

```ts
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
```

---

### Task 8: useReminders.ts

**Files:**
- Create: `block-reminder-board/frontend/src/hooks/useReminders.ts`

- [ ] **Step 1: Create `frontend/src/hooks/useReminders.ts`**

```ts
import { useEffect, useRef, useState } from 'react';
import { listMyReminders, scheduleReminder, cancelReminder } from '../api/gear';
import type { ReminderInfo, WalletAccount, ToastEntry } from '../types';

export interface UseRemindersResult {
  refresh: () => Promise<void>;
  schedule: (title: string, afterBlocks: number) => Promise<void>;
  cancel: (id: bigint) => Promise<void>;
  cancelingId: bigint | null;
}

export function useReminders(
  account: WalletAccount | null,
  reminders: ReminderInfo[],
  setReminders: (r: ReminderInfo[]) => void,
  setRemindersLoading: (v: boolean) => void,
  setTxOverlay: (msg: string | null) => void,
  addToast: (type: ToastEntry['type'], message: string) => void,
): UseRemindersResult {
  const [cancelingId, setCancelingId] = useState<bigint | null>(null);

  // Keep a ref to latest reminders so the polling interval sees current state
  // without the interval needing to be torn down and re-created on every update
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

  // Fetch whenever the connected account address changes (covers first connect
  // AND switching accounts without disconnecting first)
  useEffect(() => {
    if (!account) return;
    setRemindersLoading(true);
    listMyReminders(account.address)
      .then(r => setReminders(r))
      .catch(() => addToast('error', 'Failed to load reminders.'))
      .finally(() => setRemindersLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.address]);

  // Polling: stable 6s interval keyed only on account address.
  // Checks remindersRef at each tick — skips network call when no Active reminders.
  useEffect(() => {
    if (!account) return;
    const id = setInterval(() => {
      if (!remindersRef.current.some(r => r.status === 'Active')) return;
      listMyReminders(account.address)
        .then(r => setReminders(r))
        .catch(() => { /* silent background poll */ });
    }, 6000);
    return () => clearInterval(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.address]);

  const schedule = async (title: string, afterBlocks: number): Promise<void> => {
    if (!account) return;
    setTxOverlay('Scheduling reminder…');
    try {
      await scheduleReminder(account.address, title, afterBlocks);
      await refresh();
      addToast('success', 'Reminder scheduled on-chain.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Cancelled') || msg.includes('1010') || msg.includes('cancel')) {
        addToast('info', 'Transaction canceled.');
      } else {
        addToast('error', `Transaction failed: ${msg}`);
      }
    } finally {
      setTxOverlay(null);
    }
  };

  const cancel = async (id: bigint): Promise<void> => {
    if (!account) return;
    setCancelingId(id);
    setTxOverlay('Canceling reminder…');
    try {
      await cancelReminder(account.address, id);
      await refresh();
      addToast('info', 'Reminder canceled.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Cancelled') || msg.includes('1010') || msg.includes('cancel')) {
        addToast('info', 'Transaction canceled.');
      } else {
        addToast('error', `Transaction failed: ${msg}`);
      }
    } finally {
      setCancelingId(null);
      setTxOverlay(null);
    }
  };

  return { refresh, schedule, cancel, cancelingId };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd block-reminder-board/frontend
npx tsc --noEmit
```

Expected: exits 0.

- [ ] **Step 3: Commit hooks**

```bash
cd block-reminder-board
git add frontend/src/hooks/
git commit -m "feat: add blockchain hooks (block subscription, wallet, reminders)"
```

---

## Chunk 4: Components

### Task 9: TopBar.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/TopBar.tsx`

- [ ] **Step 1: Create `frontend/src/components/TopBar.tsx`**

```tsx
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
```

---

### Task 10: ScheduleForm.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/ScheduleForm.tsx`

- [ ] **Step 1: Create `frontend/src/components/ScheduleForm.tsx`**

```tsx
import { useState } from 'react';
import type { WalletAccount } from '../types';

interface ScheduleFormProps {
  account: WalletAccount | null;
  onSchedule: (title: string, afterBlocks: number) => void;
  disabled: boolean;
}

const PRESETS = [
  { label: '1 min',  blocks: 20   },
  { label: '6 min',  blocks: 120  },
  { label: '30 min', blocks: 600  },
  { label: '1 hr',   blocks: 1200 },
  { label: '2 hr',   blocks: 2400 },
];

export function ScheduleForm({ account, onSchedule, disabled }: ScheduleFormProps) {
  const [title,  setTitle]  = useState('');
  const [blocks, setBlocks] = useState(120);

  const minsLeft = Math.round(blocks * 3 / 60);
  const estimateLabel = minsLeft < 60
    ? `${minsLeft} min`
    : `${(minsLeft / 60).toFixed(1)} hr`;

  const clamp = (v: number) => Math.max(1, Math.min(2_147_483_647, v));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || blocks < 1 || !account) return;
    onSchedule(title.trim(), blocks);
    setTitle('');
  };

  const isDisabled = disabled || !account;

  return (
    <section className="panel-left">
      <p className="section-heading">New Reminder</p>

      <h1 className="display-heading">
        Set it.<br />
        <em>Forget</em> it.<br />
        Receive it.
      </h1>
      <p className="display-subtext">
        Reminders live entirely on-chain. No servers, no cron jobs —
        just a delayed self-message waking up at your target block.
      </p>

      <form className="form" onSubmit={handleSubmit}>
        <div className="form-field">
          <label className="form-label" htmlFor="reminder-title">Reminder Title</label>
          <input
            className="form-input"
            type="text"
            id="reminder-title"
            placeholder="e.g. Stand-up meeting"
            maxLength={128}
            required
            value={title}
            onChange={e => setTitle(e.target.value)}
            disabled={isDisabled}
          />
        </div>

        <div className="form-field">
          <label className="form-label">Fire After</label>
          <div className="slider-wrapper">
            <div className="slider-display">
              <span className="slider-value">{blocks.toLocaleString()}</span>
              <div>
                <div className="slider-unit">blocks</div>
                <div className="slider-estimate">
                  ≈ <span>{estimateLabel}</span> from now
                </div>
              </div>
            </div>

            <input
              className="form-range"
              type="range"
              min={1}
              max={2880}
              value={Math.min(blocks, 2880)}
              onChange={e => setBlocks(clamp(Number(e.target.value)))}
              disabled={isDisabled}
            />

            <div className="presets">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  type="button"
                  className="preset-btn"
                  onClick={() => setBlocks(p.blocks)}
                  disabled={isDisabled}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="blocks-manual">
              <input
                type="number"
                min={1}
                max={2147483647}
                value={blocks}
                onChange={e => setBlocks(clamp(Number(e.target.value)))}
                disabled={isDisabled}
              />
              <span className="blocks-manual-label">blocks (manual)</span>
            </div>
          </div>
        </div>

        <div className="gas-info">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
          Gas auto-calculated + 5 GGAS reserve for delayed trigger
        </div>

        <button
          className={`submit-btn${disabled ? ' loading' : ''}`}
          type="submit"
          disabled={isDisabled || !title.trim()}
        >
          {!account ? (
            <>Connect wallet to schedule</>
          ) : disabled ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
              Processing…
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 5v14M5 12l7 7 7-7"/>
              </svg>
              Schedule Reminder
            </>
          )}
        </button>
      </form>
    </section>
  );
}
```

---

### Task 11: ReminderCard.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/ReminderCard.tsx`

- [ ] **Step 1: Create `frontend/src/components/ReminderCard.tsx`**

```tsx
import type { ReminderInfo } from '../types';

interface ReminderCardProps {
  reminder: ReminderInfo;
  currentBlock: number;
  onCancel: (id: bigint) => void;
  canceling: boolean;
}

export function ReminderCard({ reminder, currentBlock, onCancel, canceling }: ReminderCardProps) {
  const blocksLeft  = Math.max(0, reminder.trigger_block - currentBlock);
  const minsLeft    = Math.round(blocksLeft * 3 / 60);
  const timeLabel   = minsLeft < 60
    ? `~${minsLeft} min`
    : `~${(minsLeft / 60).toFixed(1)} hr`;
  const statusClass = reminder.status.toLowerCase();

  return (
    <div className={`reminder-card ${statusClass}`}>
      <div className="reminder-body">
        <div className="reminder-title">{reminder.title}</div>

        <div className="reminder-meta">
          <span className="reminder-id">
            ID <span>#{reminder.id.toString()}</span>
          </span>
          <div className="reminder-block-info">
            <span>
              trigger <span className="block-val">{reminder.trigger_block.toLocaleString()}</span>
            </span>
          </div>
        </div>

        {reminder.status === 'Active' && (
          <div className="progress-bar-wrapper">
            <div className="progress-label">
              <span className="blocks-left">{blocksLeft.toLocaleString()} blocks left</span>
              <span>{timeLabel}</span>
            </div>
          </div>
        )}

        <span className={`status-badge ${statusClass}`}>
          <span className="status-dot" />
          {reminder.status}
        </span>
      </div>

      <div className="reminder-actions">
        {reminder.status === 'Active' && (
          <button
            className="cancel-btn"
            onClick={() => onCancel(reminder.id)}
            disabled={canceling}
          >
            {canceling ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            )}
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
```

---

### Task 12: ReminderList.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/ReminderList.tsx`

- [ ] **Step 1: Create `frontend/src/components/ReminderList.tsx`**

```tsx
import type { ReminderInfo } from '../types';
import { ReminderCard } from './ReminderCard';

type Filter = 'all' | 'active' | 'triggered' | 'canceled';

interface ReminderListProps {
  reminders: ReminderInfo[];
  loading: boolean;
  currentBlock: number;
  filter: Filter;
  onFilter: (f: Filter) => void;
  onCancel: (id: bigint) => void;
  cancelingId: bigint | null;
}

const TABS: { label: string; value: Filter }[] = [
  { label: 'All',       value: 'all'       },
  { label: 'Active',    value: 'active'    },
  { label: 'Triggered', value: 'triggered' },
  { label: 'Canceled',  value: 'canceled'  },
];

export function ReminderList({
  reminders, loading, currentBlock, filter, onFilter, onCancel, cancelingId,
}: ReminderListProps) {
  const activeCount    = reminders.filter(r => r.status === 'Active').length;
  const triggeredCount = reminders.filter(r => r.status === 'Triggered').length;
  const canceledCount  = reminders.filter(r => r.status === 'Canceled').length;

  const visible = filter === 'all'
    ? reminders
    : reminders.filter(r => r.status.toLowerCase() === filter);

  if (loading) {
    return (
      <section className="panel-right">
        <p className="section-heading">My Reminders</p>
        <p className="loading-text">Loading reminders…</p>
      </section>
    );
  }

  return (
    <section className="panel-right">
      <p className="section-heading">My Reminders</p>

      {reminders.length > 0 && (
        <div className="stats-row">
          <div className="stat-chip">
            <span className="stat-count amber">{activeCount}</span>
            <span className="stat-label">Active</span>
          </div>
          <div className="stat-chip">
            <span className="stat-count teal">{triggeredCount}</span>
            <span className="stat-label">Triggered</span>
          </div>
          <div className="stat-chip">
            <span className="stat-count muted">{canceledCount}</span>
            <span className="stat-label">Canceled</span>
          </div>
        </div>
      )}

      {reminders.length > 0 && (
        <div className="filter-tabs">
          {TABS.map(tab => (
            <button
              key={tab.value}
              className={`filter-tab${filter === tab.value ? ' active' : ''}`}
              onClick={() => onFilter(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="4" width="18" height="18" rx="2"/>
              <path d="M16 2v4M8 2v4M3 10h18"/>
            </svg>
          </div>
          <p className="empty-title">No reminders yet</p>
          <p className="empty-sub">
            {reminders.length === 0
              ? 'Schedule your first on-chain reminder using the form on the left.'
              : `No ${filter} reminders.`
            }
          </p>
        </div>
      ) : (
        <div className="reminders-list">
          {visible.map(r => (
            <ReminderCard
              key={r.id.toString()}
              reminder={r}
              currentBlock={currentBlock}
              onCancel={onCancel}
              canceling={cancelingId?.toString() === r.id.toString()}
            />
          ))}
        </div>
      )}
    </section>
  );
}
```

---

### Task 13: WalletModal.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/WalletModal.tsx`

- [ ] **Step 1: Create `frontend/src/components/WalletModal.tsx`**

```tsx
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
```

---

### Task 14: TxOverlay.tsx + Toast.tsx + Footer.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/components/TxOverlay.tsx`
- Create: `block-reminder-board/frontend/src/components/Toast.tsx`
- Create: `block-reminder-board/frontend/src/components/Footer.tsx`

- [ ] **Step 1: Create `frontend/src/components/TxOverlay.tsx`**

```tsx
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
```

- [ ] **Step 2: Create `frontend/src/components/Toast.tsx`**

```tsx
import { useEffect } from 'react';
import type { ToastEntry } from '../types';

interface ToastProps {
  toasts: ToastEntry[];
  onRemove: (id: number) => void;
}

function ToastIcon({ type }: { type: ToastEntry['type'] }) {
  if (type === 'success') return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
  if (type === 'error') return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  );
  return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  );
}

function SingleToast({ toast, onRemove }: { toast: ToastEntry; onRemove: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const title = toast.type === 'success' ? 'Success'
    : toast.type === 'error' ? 'Error'
    : 'Info';

  return (
    <div className={`toast ${toast.type}`}>
      <ToastIcon type={toast.type} />
      <div className="toast-body">
        <div className="toast-title">{title}</div>
        <div className="toast-msg">{toast.message}</div>
      </div>
      <button className="toast-close" onClick={() => onRemove(toast.id)}>×</button>
      <div className="toast-progress">
        <div className="toast-progress-fill" />
      </div>
    </div>
  );
}

export function Toast({ toasts, onRemove }: ToastProps) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <SingleToast key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Create `frontend/src/components/Footer.tsx`**

```tsx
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
```

- [ ] **Step 4: Verify TypeScript compiles**

```bash
cd block-reminder-board/frontend
npx tsc --noEmit
```

Expected: exits 0.

- [ ] **Step 5: Commit components**

```bash
cd block-reminder-board
git add frontend/src/components/
git commit -m "feat: add all 8 UI components"
```

---

## Chunk 5: App.tsx + Integration

### Task 15: App.tsx + main.tsx

**Files:**
- Create: `block-reminder-board/frontend/src/App.tsx`
- Modify: `block-reminder-board/frontend/src/main.tsx`

- [ ] **Step 1: Create `frontend/src/App.tsx`**

```tsx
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

  const { schedule, cancel, cancelingId } = useReminders(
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
          cancelingId={cancelingId}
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
```

- [ ] **Step 2: Replace `frontend/src/main.tsx` stub**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 3: Final TypeScript compile**

```bash
cd block-reminder-board/frontend
npx tsc --noEmit
```

Expected: exits 0. If `noUnusedLocals` or `noUnusedParameters` triggers on any import, remove or prefix with `_`.

---

### Task 16: Smoke test

- [ ] **Step 1: Start dev server**

```bash
cd block-reminder-board/frontend
npm run dev
```

Open the displayed localhost URL. Verify in the browser:

1. Page renders with dark background, no white flash
2. Fonts load (Cormorant Garamond + JetBrains Mono visible)
3. Block counter shows `—` then updates to a number > 0 within ~5s (live chain connection)
4. "Connect Wallet" amber button visible in top-right
5. Left panel shows "New Reminder" heading with the slider form
6. Right panel shows empty state with calendar icon
7. Footer shows truncated program ID + links
8. No console errors (open DevTools → Console)

If block counter stays at `—` after 10s: check `VITE_RPC_URL` in `.env` and network connectivity to `wss://testnet.vara.network`.

- [ ] **Step 2: Test wallet connection (requires Polkadot.js extension)**

1. Click "Connect Wallet" → modal opens
2. Select an account → modal closes, wallet address shown in top-right
3. Reminders panel shows "Loading reminders…" then either the empty state or existing reminders
4. No console errors

- [ ] **Step 3: Commit integration**

```bash
cd block-reminder-board
git add frontend/src/App.tsx frontend/src/main.tsx .gitignore
git commit -m "feat: wire App.tsx and main.tsx — Block Reminder Board frontend complete"
```

---

## Troubleshooting Reference

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| TypeScript error on `sails.services.ReminderBoard.queries.ListMyReminders(addr)` | sails-js types don't accept plain string | Cast: `(... as Function)(addr)` or `(... as unknown as (o: {origin:string}) => Promise<unknown>)({origin:addr})` |
| `gasInfo.min_limit` is undefined | sails-js version returns gas differently | Log `gasInfo` and find the correct field; alternatives: `gasInfo.waited`, `gasInfo.minLimit` |
| `web3Enable` returns empty array | Extension not installed or not enabled for localhost | Install Polkadot.js extension, grant access to localhost |
| Block counter doesn't update | WS connection refused | Check `VITE_RPC_URL`; try `wss://testnet.vara.network` from browser console |
| `ListMyReminders` returns empty despite having reminders | Wrong account address format | @polkadot/extension-dapp returns SS58 addresses; the program uses them directly — should work |
| `signAndSend` throws `1010: Invalid Transaction` | Insufficient balance for gas | Fund the account with testnet VARA from the faucet |
