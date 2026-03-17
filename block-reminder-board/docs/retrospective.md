# Block Reminder Board — Implementation Retrospective

## Challenges During Implementation

### 1. sails-rs API Churn Between Versions
The biggest time sink. Features were renamed (`"build"` → `"wasm-builder"`), method names changed (`notify_on` → `emit_event`), and `#[export]` became mandatory on all service methods in 0.10. None of this was surfaced early — only discovered through compiler errors after already being on the wrong path.

### 2. Transitive SCALE Codec Crate Paths
Every derived type required both attributes:
```rust
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
```
This is a `no_std` constraint (no direct `parity-scale-codec` dependency), but it is non-obvious boilerplate that hits every single type definition. Missing either attribute produces confusing proc-macro errors.

### 3. gtest API Mental Model
`program.send_bytes()` returns `MessageId`, not a result. You then call `system.run_next_block()` → `BlockRunResult`. The reply lives in `r.log()`, not in a return value. This is fundamentally different from typical test helper patterns and caused several cascading type errors before the model was internalized.

### 4. Delayed Self-Message Payload Format
Sails' wire format requires manual encoding:
```rust
let payload = [
    "ReminderBoard".encode(),
    "TriggerReminder".encode(),
    id.encode(),
].concat();
```
There is no helper for this in sails-rs and it is not obviously documented. The correct format was derived from understanding SCALE encoding combined with Sails' routing logic — a significant gap for anyone building timed/deferred patterns.

### 5. `Program<'a>` Borrows `System`
Rust borrow rules prevent extracting a `setup()` helper that returns both `System` and `Program<'_>`. This forces boilerplate duplication across every test function. Minor ergonomics issue but adds friction to test writing.

### 6. vara-skills Marketplace Schema Bug
The upstream `gear-foundation/vara-skills` repo has `"source": "."` in `marketplace.json`, which fails Claude Code's JSON schema validation. This required cloning the repo locally, patching it to `"source": "./"`, and installing as a local directory marketplace — a fragile setup that breaks after a `/tmp/` clear or reboot.

---

## What Could Be Improved in the Program

| Area | Issue | Suggestion |
|------|-------|------------|
| Constructor | No minimum guard on `trigger_gas` | Panic on `trigger_gas == 0` |
| Query scaling | `list_my_reminders` iterates all reminders | Add a secondary index `BTreeMap<ActorId, Vec<u64>>` |
| IDL exposure | `trigger_reminder` appears as a public method in the IDL | Add doc convention or marker to signal internal-only |
| Pagination | `list_my_reminders` could OOM with many reminders | Add offset/limit parameters |

---

## What Should Be Added to vara-skills

### `references/sails-rs-imports.md` — Import Cheat Sheet
- Exact import paths: `sails_rs::cell::RefCell`, `collections::BTreeMap`, `sails_rs::gstd::{exec, msg}`
- The `#[codec(crate = ...)]` / `#[scale_info(crate = ...)]` boilerplate pattern with explanation
- Version matrix: what changed between 0.7 / 0.9 / 0.10

### `references/gtest-patterns.md` — gtest Cookbook
- `send_bytes` → `MessageId` + `run_next_block` → `BlockRunResult` flow
- How to decode replies from `r.log()` (payload stripping + SCALE decode)
- Testing delayed messages with `run_to_block(n)`
- Why you cannot extract `(System, Program)` from a shared helper function
- Failure detection pattern: `r.failed.contains(&msg_id)`

### `references/delayed-message-pattern.md` — Self-Trigger Recipe
- Exact payload encoding for Sails route: `[svc.encode(), method.encode(), arg.encode()].concat()`
- `msg::send_bytes_with_gas_delayed` signature, gas sizing, and value considerations
- The `msg::source() == exec::program_id()` guard pattern
- Idempotency strategy for canceled/already-triggered states

### Cargo.toml Template Snippet in `ship-sails-app`
The correct feature flags per section, consolidated:
```toml
[dependencies]
sails-rs = "0.10"

[build-dependencies]
sails-rs = { version = "0.10", features = ["wasm-builder"] }

[dev-dependencies]
sails-rs = { version = "0.10", features = ["gtest"] }
```
This alone would have saved multiple error/fix cycles.

### Delayed Self-Message Pattern in `ship-sails-app`
The timed/deferred action pattern (auctions, vesting, reminders, timeouts) is common enough to deserve a named scaffold with copy-paste boilerplate: payload encoding, gas forwarding, guard check, and idempotency stub.

### Fix Upstream Marketplace Schema
Change `"source": "."` to `"source": "./"` in `gear-foundation/vara-skills` upstream `marketplace.json`. Without this, `claude plugin marketplace add` with the GitHub URL is permanently broken for all users.
