# Block Reminder Board

A decentralized reminder application built on [Vara Network](https://vara.network/). On Vara, time is measured in blocks — there is no native "schedule a task in X seconds" primitive. This app lets users schedule on-chain reminders that fire automatically after a given number of blocks, without any off-chain cron jobs.

Users can schedule a titled reminder, choose how many blocks until it triggers, and cancel it at any time before it fires. All scheduling is handled entirely on-chain via Gear's delayed messaging.

![Block Reminder Board](docs/block-reminder-board.jpg)

---

## Tech Stack

- **Smart contract**: Rust + [Sails](https://github.com/gear-tech/sails) (Gear/Vara framework)
- **Frontend**: React + TypeScript + Vite, using `@gear-js/api` and `sails-js`

---

## Run Locally

### 1. Deploy the Smart Contract

1. Open [Gear IDEA](https://idea.gear-tech.io/)
2. Connect your Vara wallet (e.g. Polkadot.js extension)
3. Upload `target/block_reminder_board.opt.wasm` as a new program
4. Use `target/block-reminder-board.idl` to set the metadata
5. Initialize the program and copy the resulting **Program Address**

### 2. Configure the Frontend

```bash
cd frontend
cp .env.example .env
```

Edit `.env` and set your program address:

```env
VITE_PROGRAM_ID=<your-program-address>
VITE_RPC_URL=wss://testnet.vara.network
```

### 3. Install Dependencies and Start Dev Server

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Project Structure

```
block-reminder-board/
├── program/          # Rust smart contract (Sails)
│   └── src/lib.rs
├── frontend/         # React + Vite frontend
│   ├── src/
│   └── public/idl/
├── target/           # Built artifacts
│   ├── block_reminder_board.opt.wasm
│   └── block-reminder-board.idl
└── docs/             # Architecture, specs, screenshots
```

---

## Building the Contract

Requires Rust with the `wasm32-unknown-unknown` target and the `gear-wasm-builder` toolchain.

```bash
cargo build --release
```

The optimized `.wasm` and `.idl` files will be output to the `target/` directory.
