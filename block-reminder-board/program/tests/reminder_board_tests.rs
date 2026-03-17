use block_reminder_board::{ReminderInfo, ReminderStatus};
use sails_rs::{
    gtest::{BlockRunResult, Program, System},
    prelude::*,
};

const ALICE: u64 = 10;
const BOB: u64 = 11;
const BALANCE: u128 = 100_000_000_000_000;
/// Gas forwarded to each delayed self-trigger (5 GGAS).
const TRIGGER_GAS: u64 = 5_000_000_000;
/// Gas limit for service calls in tests.
const GAS_LIMIT: u64 = 50_000_000_000;

// ── Helpers ───────────────────────────────────────────────────────────────────

/// Strip the Sails route prefix then decode the return value.
fn decode_reply<T: Decode>(payload: &[u8], service: &str, method: &str) -> T {
    let skip = service.encode().len() + method.encode().len();
    T::decode(&mut &payload[skip..]).expect("failed to decode reply")
}

/// Encode a Sails constructor call payload.
macro_rules! ctor {
    ($name:expr $(, $arg:expr)*) => {{
        let mut bytes = $name.encode();
        $( bytes.extend_from_slice(&$arg.encode()); )*
        bytes
    }};
}

/// Encode a Sails service call payload.
macro_rules! call {
    ($svc:expr, $method:expr $(, $arg:expr)*) => {{
        let mut bytes = $svc.encode();
        bytes.extend_from_slice(&$method.encode());
        $( bytes.extend_from_slice(&$arg.encode()); )*
        bytes
    }};
}

/// Find the reply to user `to` in `result` and decode it.
fn find_reply<T: Decode>(result: &BlockRunResult, to: u64, service: &str, method: &str) -> Option<T> {
    let actor_id = ActorId::from(to);
    result
        .log()
        .iter()
        .find(|l| l.destination() == actor_id)
        .map(|l| decode_reply(l.payload(), service, method))
}

// ── Tests ─────────────────────────────────────────────────────────────────────

/// Happy path: schedule fires automatically after N blocks.
#[test]
fn schedule_and_trigger() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    let program = Program::current_opt(&system);

    // Deploy
    let id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    let r = system.run_next_block(); // block 1
    assert!(!r.failed.contains(&id), "init failed");

    // schedule_reminder("stand-up", 5) — trigger_block = 2 + 5 = 7
    let id = program.send_bytes_with_gas(
        ALICE,
        call!("ReminderBoard", "ScheduleReminder", "stand-up".to_string(), 5u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block(); // block 2
    assert!(!r.failed.contains(&id), "schedule_reminder panicked");
    let returned_id: Option<u64> = find_reply(&r, ALICE, "ReminderBoard", "ScheduleReminder");
    assert_eq!(returned_id, Some(0));

    // Before trigger: Active
    let id = program.send_bytes(ALICE, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block(); // block 3
    assert!(!r.failed.contains(&id));
    let reminders: Vec<ReminderInfo> =
        find_reply(&r, ALICE, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(reminders[0].status, ReminderStatus::Active);

    // Advance to trigger block — delayed self-message fires at block 7
    system.run_to_block(7);

    // After trigger: Triggered
    let id = program.send_bytes(ALICE, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block(); // block 8
    assert!(!r.failed.contains(&id));
    let reminders: Vec<ReminderInfo> =
        find_reply(&r, ALICE, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(
        reminders[0].status,
        ReminderStatus::Triggered,
        "reminder must be Triggered after block 7"
    );
}

/// Cancel before trigger; delayed self-message becomes a no-op.
#[test]
fn cancel_before_trigger() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    let program = Program::current_opt(&system);

    let id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));

    // Schedule with 10-block window — trigger_block = 2 + 10 = 12
    let id = program.send_bytes_with_gas(
        ALICE,
        call!("ReminderBoard", "ScheduleReminder", "weekly-sync".to_string(), 10u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block(); // block 2
    assert!(!r.failed.contains(&id));

    // Cancel immediately (id = 0)
    let id = program.send_bytes(ALICE, call!("ReminderBoard", "CancelReminder", 0u64));
    let r = system.run_next_block(); // block 3
    assert!(!r.failed.contains(&id), "cancel_reminder panicked");

    // State: Canceled
    let _id = program.send_bytes(ALICE, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block();
    let reminders: Vec<ReminderInfo> =
        find_reply(&r, ALICE, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(reminders[0].status, ReminderStatus::Canceled);

    // Advance past trigger block — delayed message is a no-op
    system.run_to_block(15);

    // Still Canceled
    let id = program.send_bytes(ALICE, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));
    let reminders: Vec<ReminderInfo> =
        find_reply(&r, ALICE, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(
        reminders[0].status,
        ReminderStatus::Canceled,
        "status must remain Canceled after no-op trigger"
    );
}

/// Each user sees only their own reminders.
#[test]
fn list_my_reminders_is_per_owner() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    system.mint_to(BOB, BALANCE);
    let program = Program::current_opt(&system);

    let id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));

    // ALICE: 2 reminders
    for title in ["alice-1", "alice-2"] {
        let id = program.send_bytes_with_gas(
            ALICE,
            call!("ReminderBoard", "ScheduleReminder", title.to_string(), 30u32),
            GAS_LIMIT,
            0,
        );
        let r = system.run_next_block();
        assert!(!r.failed.contains(&id));
    }

    // BOB: 1 reminder
    let id = program.send_bytes_with_gas(
        BOB,
        call!("ReminderBoard", "ScheduleReminder", "bob-1".to_string(), 30u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));

    // Query ALICE
    let _ = program.send_bytes(ALICE, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block();
    let alice_list: Vec<ReminderInfo> =
        find_reply(&r, ALICE, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(alice_list.len(), 2, "ALICE must see 2 reminders");

    // Query BOB
    let _ = program.send_bytes(BOB, call!("ReminderBoard", "ListMyReminders"));
    let r = system.run_next_block();
    let bob_list: Vec<ReminderInfo> =
        find_reply(&r, BOB, "ReminderBoard", "ListMyReminders").unwrap();
    assert_eq!(bob_list.len(), 1, "BOB must see 1 reminder");
    assert_eq!(bob_list[0].title, "bob-1");
}

/// after_blocks = 0 panics.
#[test]
fn zero_after_blocks_panics() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    let program = Program::current_opt(&system);

    let _id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    system.run_next_block();

    let bad_id = program.send_bytes_with_gas(
        ALICE,
        call!("ReminderBoard", "ScheduleReminder", "bad".to_string(), 0u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block();
    assert!(r.failed.contains(&bad_id), "zero after_blocks must panic");
}

/// Non-owner cancel panics.
#[test]
fn cancel_by_non_owner_panics() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    system.mint_to(BOB, BALANCE);
    let program = Program::current_opt(&system);

    let _id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    system.run_next_block();

    let id = program.send_bytes_with_gas(
        ALICE,
        call!("ReminderBoard", "ScheduleReminder", "private".to_string(), 5u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));

    // BOB tries to cancel ALICE's reminder (id = 0)
    let cancel_id = program.send_bytes(BOB, call!("ReminderBoard", "CancelReminder", 0u64));
    let r = system.run_next_block();
    assert!(r.failed.contains(&cancel_id), "non-owner cancel must panic");
}

/// External caller cannot invoke trigger_reminder.
#[test]
fn external_trigger_panics() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    let program = Program::current_opt(&system);

    let _id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    system.run_next_block();

    let id = program.send_bytes_with_gas(
        ALICE,
        call!("ReminderBoard", "ScheduleReminder", "test".to_string(), 20u32),
        GAS_LIMIT,
        0,
    );
    let r = system.run_next_block();
    assert!(!r.failed.contains(&id));

    // ALICE calls trigger_reminder directly — must panic
    let trigger_id = program.send_bytes(ALICE, call!("ReminderBoard", "TriggerReminder", 0u64));
    let r = system.run_next_block();
    assert!(r.failed.contains(&trigger_id), "external trigger must panic");
}

/// IDs are sequential: 0, 1, 2, …
#[test]
fn ids_are_sequential() {
    let system = System::new();
    system.init_logger();
    system.mint_to(ALICE, BALANCE);
    let program = Program::current_opt(&system);

    let _id = program.send_bytes(ALICE, ctor!("New", TRIGGER_GAS));
    system.run_next_block();

    for expected_id in 0u64..3 {
        let sched_id = program.send_bytes_with_gas(
            ALICE,
            call!(
                "ReminderBoard",
                "ScheduleReminder",
                format!("r-{expected_id}"),
                20u32
            ),
            GAS_LIMIT,
            0,
        );
        let r = system.run_next_block();
        assert!(!r.failed.contains(&sched_id));
        let returned: Option<u64> = find_reply(&r, ALICE, "ReminderBoard", "ScheduleReminder");
        assert_eq!(returned, Some(expected_id), "id must be sequential");
    }
}
