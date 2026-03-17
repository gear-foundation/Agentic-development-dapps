export const IDL = `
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
  New : (trigger_gas: u64);
};

service ReminderBoard {
  CancelReminder : (reminder_id: u64) -> null;
  TriggerMyReminder : (reminder_id: u64) -> null;
  RemoveReminder : (reminder_id: u64) -> null;
  RemoveBatch : (reminder_ids: vec u64) -> null;
  ScheduleReminder : (title: str, after_blocks: u32) -> u64;
  TriggerReminder : (reminder_id: u64) -> null;
  query CurrentBlock : () -> u32;
  query ListMyReminders : () -> vec ReminderInfo;

  events {
    ReminderScheduled: struct { id: u64, owner: actor_id, title: str, trigger_block: u32 };
    ReminderTriggered: struct { id: u64, owner: actor_id };
    ReminderCanceled: struct { id: u64, owner: actor_id };
  }
};
`;
