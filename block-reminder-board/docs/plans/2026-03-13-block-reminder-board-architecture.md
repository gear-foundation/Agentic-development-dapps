# Architecture Note

## Summary
Single Sails program, one `ReminderBoard` service. Program-owned state in `RefCell`. Delayed self-message drives the trigger path. No async/await needed in the service because all work is synchronous from the service's perspective; the async part is handled by the Gear scheduler via the delayed message.

## Program And Service Boundaries
- `#[program] ReminderBoardProgram` — thin: constructor wires state + trigger_gas config, exposes `ReminderBoard` service
- `#[service] ReminderBoardService<'a>` — owns all business logic:
  - commands: `schedule_reminder`, `cancel_reminder`, `trigger_reminder`
  - query: `list_my_reminders`
  - events: `ReminderBoardEvents`

## State Ownership
**Pattern: program-owned state** — `RefCell<ReminderBoardData>` held on `ReminderBoardProgram`, borrowed into the service on each call.

```
ReminderBoardData {
    next_id: u64,
    reminders: BTreeMap<u64, Reminder>,
    trigger_gas: u64,       // gas budget allocated to each delayed self-message
}

Reminder {
    id: u64,
    owner: ActorId,
    title: String,
    trigger_block: u32,     // exec::block_height() + after_blocks at schedule time
    status: ReminderStatus, // Active | Triggered | Canceled
}
```

## Message Flow

### schedule_reminder
1. Validate `after_blocks >= 1`
2. Allocate `id = next_id++`
3. Insert `Reminder { status: Active, trigger_block: block_height + after_blocks, … }`
4. Encode route bytes: `["ReminderBoard", "TriggerReminder", id].concat()`
5. `msg::send_bytes_with_gas_delayed(program_id, payload, trigger_gas, 0, after_blocks)`
6. Emit `ReminderScheduled`
7. Return `id`

### cancel_reminder
1. Look up reminder by ID — panic if not found
2. Assert `reminder.owner == msg::source()` — panic if not owner
3. Assert `reminder.status == Active` — panic if already triggered/canceled
4. Set `status = Canceled`
5. Emit `ReminderCanceled`

### trigger_reminder (internal)
1. Assert `msg::source() == exec::program_id()` — panic if not self
2. Look up reminder — panic if not found
3. If `status == Canceled` → return (no-op, idempotent)
4. Set `status = Triggered`
5. Emit `ReminderTriggered`

### list_my_reminders (query)
- Filter `reminders` by `owner == msg::source()`
- Return `Vec<ReminderInfo>` (id, title, trigger_block, status)

## Routing And Public Interface
Sails default routes (PascalCase of method name):
- `ReminderBoard/ScheduleReminder`
- `ReminderBoard/CancelReminder`
- `ReminderBoard/TriggerReminder`  ← also the target of the delayed self-message
- `ReminderBoard/ListMyReminders`

## Generated Client Or IDL Impact
- `build.rs` calls `sails_rs::build_wasm()` in the program crate
- A separate `wasm` crate (or the program crate itself in `no_std` mode) is the Wasm output
- IDL is auto-generated at build time; typed Rust test client available via `include!(concat!(env!("OUT_DIR"), "/..."))` in the tests crate

## Off-Chain Components
None. The delayed self-message is fully on-chain.

## Failure And Recovery Paths
- Delayed trigger arrives after cancellation → no-op branch, no event, safe
- `trigger_gas` too low → delayed message panics silently on-chain (reminder stuck in Active); set a generous default (e.g. 5 GGAS = `5_000_000_000`)
- `schedule_reminder` caller must attach enough gas to cover both their execution and the `trigger_gas` deduction

## Open Questions
- Should `trigger_gas` be configurable per-call or only at construction? → constructor-only for v1 (simpler state)
- Should triggered/canceled reminders be prunable? → out of scope for v1
