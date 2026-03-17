#![no_std]

use sails_rs::{
    cell::RefCell,
    gstd::{exec, msg},
    prelude::*,
};

use collections::BTreeMap;

// ── State ─────────────────────────────────────────────────────────────────────

pub struct ReminderBoardData {
    pub next_id: u64,
    pub reminders: BTreeMap<u64, Reminder>,
    /// Gas forwarded to each delayed self-trigger message.
    pub trigger_gas: u64,
}

impl ReminderBoardData {
    fn new(trigger_gas: u64) -> Self {
        Self {
            next_id: 0,
            reminders: BTreeMap::new(),
            trigger_gas,
        }
    }
}

#[derive(Clone, Debug, Encode, Decode, TypeInfo)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct Reminder {
    pub id: u64,
    pub owner: ActorId,
    pub title: String,
    /// Absolute block height at which the trigger fires.
    pub trigger_block: u32,
    pub status: ReminderStatus,
}

#[derive(Clone, Debug, PartialEq, Eq, Encode, Decode, TypeInfo)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub enum ReminderStatus {
    Active,
    Triggered,
    Canceled,
}

/// Lightweight DTO returned by list queries.
#[derive(Clone, Debug, Encode, Decode, TypeInfo)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub struct ReminderInfo {
    pub id: u64,
    pub title: String,
    pub trigger_block: u32,
    pub status: ReminderStatus,
}

// ── Events ────────────────────────────────────────────────────────────────────

#[event]
#[derive(Clone, Debug, Encode, Decode, TypeInfo)]
#[codec(crate = sails_rs::scale_codec)]
#[scale_info(crate = sails_rs::scale_info)]
pub enum ReminderBoardEvents {
    ReminderScheduled {
        id: u64,
        owner: ActorId,
        title: String,
        trigger_block: u32,
    },
    ReminderTriggered {
        id: u64,
        owner: ActorId,
    },
    ReminderCanceled {
        id: u64,
        owner: ActorId,
    },
}

// ── Service ───────────────────────────────────────────────────────────────────

pub struct ReminderBoardService<'a> {
    data: &'a RefCell<ReminderBoardData>,
}

impl<'a> ReminderBoardService<'a> {
    pub fn new(data: &'a RefCell<ReminderBoardData>) -> Self {
        Self { data }
    }
}

#[service(events = ReminderBoardEvents)]
impl ReminderBoardService<'_> {
    /// Schedule a reminder to fire after `after_blocks` blocks.
    /// Returns the new reminder ID.
    /// The caller must attach enough gas to cover the `trigger_gas` deduction.
    #[export]
    pub fn schedule_reminder(&mut self, title: String, after_blocks: u32) -> u64 {
        assert!(after_blocks >= 1, "after_blocks must be at least 1");

        let current_block = exec::block_height();
        let trigger_block = current_block
            .checked_add(after_blocks)
            .expect("block overflow");

        let id = {
            let mut d = self.data.borrow_mut();
            let id = d.next_id;
            d.next_id = id + 1;
            d.reminders.insert(
                id,
                Reminder {
                    id,
                    owner: msg::source(),
                    title: title.clone(),
                    trigger_block,
                    status: ReminderStatus::Active,
                },
            );
            id
        };

        let trigger_gas = self.data.borrow().trigger_gas;

        // Sails route payload: service_name ++ method_name ++ args,
        // each SCALE-encoded (compact-length + bytes), then concatenated.
        let payload = [
            "ReminderBoard".encode(),
            "TriggerReminder".encode(),
            id.encode(),
        ]
        .concat();

        msg::send_bytes_with_gas_delayed(
            exec::program_id(),
            payload,
            trigger_gas,
            0,
            after_blocks,
        )
        .expect("failed to send delayed trigger");

        self.emit_event(ReminderBoardEvents::ReminderScheduled {
            id,
            owner: msg::source(),
            title,
            trigger_block,
        })
        .expect("failed to emit ReminderScheduled");

        id
    }

    /// Cancel an active reminder owned by the caller.
    #[export]
    pub fn cancel_reminder(&mut self, reminder_id: u64) {
        let caller = msg::source();

        let owner = {
            let mut d = self.data.borrow_mut();
            let r = d
                .reminders
                .get_mut(&reminder_id)
                .expect("reminder not found");
            assert_eq!(r.owner, caller, "not the reminder owner");
            assert_eq!(r.status, ReminderStatus::Active, "reminder is not active");
            r.status = ReminderStatus::Canceled;
            r.owner
        };

        self.emit_event(ReminderBoardEvents::ReminderCanceled {
            id: reminder_id,
            owner,
        })
        .expect("failed to emit ReminderCanceled");
    }

    /// Internal: called only by the program itself via the delayed self-message.
    /// Any external caller panics at the source guard.
    #[export]
    pub fn trigger_reminder(&mut self, reminder_id: u64) {
        assert_eq!(
            msg::source(),
            exec::program_id(),
            "trigger_reminder: only the program itself may call this"
        );

        let triggered = {
            let mut d = self.data.borrow_mut();
            // Silently return if removed or already non-active (e.g. manually triggered/removed).
            let Some(r) = d.reminders.get_mut(&reminder_id) else { return; };
            if r.status != ReminderStatus::Active {
                return;
            }
            r.status = ReminderStatus::Triggered;
            (r.id, r.owner)
        };

        self.emit_event(ReminderBoardEvents::ReminderTriggered {
            id: triggered.0,
            owner: triggered.1,
        })
        .expect("failed to emit ReminderTriggered");
    }

    /// Manually trigger an active reminder owned by the caller.
    #[export]
    pub fn trigger_my_reminder(&mut self, reminder_id: u64) {
        let caller = msg::source();
        let triggered = {
            let mut d = self.data.borrow_mut();
            let r = d
                .reminders
                .get_mut(&reminder_id)
                .expect("reminder not found");
            assert_eq!(r.owner, caller, "not the reminder owner");
            assert_eq!(r.status, ReminderStatus::Active, "reminder is not active");
            r.status = ReminderStatus::Triggered;
            (r.id, r.owner)
        };
        self.emit_event(ReminderBoardEvents::ReminderTriggered {
            id: triggered.0,
            owner: triggered.1,
        })
        .expect("failed to emit ReminderTriggered");
    }

    /// Remove a reminder owned by the caller from storage (any status).
    #[export]
    pub fn remove_reminder(&mut self, reminder_id: u64) {
        let caller = msg::source();
        let mut d = self.data.borrow_mut();
        let r = d.reminders.get(&reminder_id).expect("reminder not found");
        assert_eq!(r.owner, caller, "not the reminder owner");
        d.reminders.remove(&reminder_id);
    }

    /// Remove multiple reminders owned by the caller in one transaction.
    #[export]
    pub fn remove_batch(&mut self, reminder_ids: Vec<u64>) {
        let caller = msg::source();
        let mut d = self.data.borrow_mut();
        for id in reminder_ids {
            let r = d.reminders.get(&id).expect("reminder not found");
            assert_eq!(r.owner, caller, "not the reminder owner");
            d.reminders.remove(&id);
        }
    }

    /// Return the current block height as seen by the Gear runtime.
    #[export]
    pub fn current_block(&self) -> u32 {
        exec::block_height()
    }

    /// Return all reminders owned by the caller, in any status.
    #[export]
    pub fn list_my_reminders(&self) -> Vec<ReminderInfo> {
        let caller = msg::source();
        self.data
            .borrow()
            .reminders
            .values()
            .filter(|r| r.owner == caller)
            .map(|r| ReminderInfo {
                id: r.id,
                title: r.title.clone(),
                trigger_block: r.trigger_block,
                status: r.status.clone(),
            })
            .collect()
    }
}

// ── Program ───────────────────────────────────────────────────────────────────

pub struct ReminderBoardProgram {
    data: RefCell<ReminderBoardData>,
}

#[program]
impl ReminderBoardProgram {
    /// Constructor. `trigger_gas` is the gas budget forwarded to each delayed
    /// self-trigger message. Recommended minimum: 5_000_000_000 (5 GGAS).
    pub fn new(trigger_gas: u64) -> Self {
        Self {
            data: RefCell::new(ReminderBoardData::new(trigger_gas)),
        }
    }

    pub fn reminder_board(&self) -> ReminderBoardService<'_> {
        ReminderBoardService::new(&self.data)
    }
}
