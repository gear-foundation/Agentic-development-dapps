# Feature Spec

## Problem
On Vara Network, time is measured in blocks. There is no native "schedule a task in X seconds" primitive. Users need an on-chain way to set reminders that fire automatically after a given number of blocks, without relying on off-chain cron jobs.

## User Goal
Schedule a titled reminder that triggers itself automatically after N blocks and can be cancelled before it fires.

## In Scope
- `schedule_reminder(title: String, after_blocks: u32) -> u64` — registers a new reminder and sends a delayed self-message; returns the reminder ID
- `cancel_reminder(reminder_id: u64)` — cancels an active reminder owned by the caller
- `list_my_reminders() -> Vec<ReminderInfo>` — returns all reminders (any status) owned by the caller
- `ReminderScheduled`, `ReminderTriggered`, `ReminderCanceled` events
- Internal `trigger_reminder(reminder_id: u64)` route called by the delayed self-message

## Out of Scope
- Off-chain notification / UI
- Snooze / reschedule
- Gas vouchers or signless flows
- Reminder content beyond a string title

## Actors
- **User**: any Vara account that schedules or cancels their own reminders
- **Program (self)**: sends the delayed trigger message; the only entity allowed to call `trigger_reminder`

## State Changes
| Action | State delta |
|---|---|
| `schedule_reminder` | Insert new `Reminder{Active}` into state; send delayed self-message |
| `cancel_reminder` | Set `Reminder.status = Canceled` |
| `trigger_reminder` (self) | Set `Reminder.status = Triggered` |

## Messages And Replies
- `schedule_reminder` → returns `u64` (new reminder ID); side-effect: queues delayed self-message
- `cancel_reminder` → returns `()` (panics on bad ID or not owner)
- `list_my_reminders` → pure query, returns `Vec<ReminderInfo>`
- `trigger_reminder` → internal command, no user-visible reply; restricted to `program_id` source

## Events
```
ReminderScheduled { id: u64, owner: ActorId, title: String, trigger_block: u32 }
ReminderTriggered { id: u64, owner: ActorId }
ReminderCanceled  { id: u64, owner: ActorId }
```

## Invariants
- Only the reminder owner can cancel it
- `trigger_reminder` is only accepted when `msg::source() == exec::program_id()`
- Triggering a `Canceled` reminder is a no-op (idempotent guard)
- `after_blocks` must be ≥ 1

## Edge Cases
- Trigger arrives for an already-canceled reminder → silent no-op, no event emitted
- Caller passes `after_blocks = 0` → panic with descriptive message
- `cancel_reminder` on unknown ID or wrong owner → panic

## Acceptance Criteria
- `schedule_reminder("stand-up", 5)` emits `ReminderScheduled` and, after 5 blocks, `ReminderTriggered`
- `cancel_reminder` before the trigger block emits `ReminderCanceled`; subsequent trigger self-message is a no-op
- `list_my_reminders` returns only the caller's reminders in all statuses
- A non-program actor cannot call `trigger_reminder`
