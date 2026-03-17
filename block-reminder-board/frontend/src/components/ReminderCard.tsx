import type { ReminderInfo } from '../types';

interface ReminderCardProps {
  reminder:     ReminderInfo;
  currentBlock: number;
  onCancel:     (id: bigint) => void;
  onTrigger:    (id: bigint) => void;
  onRemove:     (id: bigint) => void;
  canceling:    boolean;
  triggering:   boolean;
  removing:     boolean;
  selected:     boolean;
  onSelect:     (id: bigint, checked: boolean) => void;
  disabled:     boolean;
}

// Spinner SVG used on loading buttons
const Spinner = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
  </svg>
);

export function ReminderCard({
  reminder, currentBlock, onCancel, onTrigger, onRemove,
  canceling, triggering, removing, selected, onSelect, disabled,
}: ReminderCardProps) {
  const blocksLeft  = Math.max(0, reminder.trigger_block - currentBlock);
  const minsLeft    = Math.round(blocksLeft * 3 / 60);
  const timeLabel   = minsLeft < 60
    ? `~${minsLeft} min`
    : `~${(minsLeft / 60).toFixed(1)} hr`;

  // Derive "Passed": on-chain Active but trigger block already reached
  const isPassed    = reminder.status === 'Active' && blocksLeft === 0;
  const displayStatus = isPassed ? 'Passed' : reminder.status;
  const statusClass   = displayStatus.toLowerCase();

  const busy = canceling || triggering || removing;

  return (
    <div className={`reminder-card ${statusClass}${selected ? ' selected' : ''}`}>
      <label className="reminder-checkbox">
        <input
          type="checkbox"
          checked={selected}
          onChange={e => onSelect(reminder.id, e.target.checked)}
          disabled={disabled}
        />
      </label>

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
              {isPassed
                ? <span className="blocks-left passed">Trigger block passed</span>
                : <><span className="blocks-left">{blocksLeft.toLocaleString()} blocks left</span><span>{timeLabel}</span></>
              }
            </div>
          </div>
        )}

        <span className={`status-badge ${statusClass}`}>
          <span className="status-dot" />
          {displayStatus}
        </span>
      </div>

      <div className="reminder-actions">
        {/* Cancel — only for Active reminders that haven't passed yet */}
        {reminder.status === 'Active' && !isPassed && (
          <button
            className="cancel-btn"
            onClick={() => onCancel(reminder.id)}
            disabled={disabled || busy}
            title="Cancel reminder"
          >
            {canceling ? <Spinner /> : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
            )}
            Cancel
          </button>
        )}

        {/* Trigger — for Active reminders (both upcoming and passed) */}
        {reminder.status === 'Active' && (
          <button
            className="trigger-btn"
            onClick={() => onTrigger(reminder.id)}
            disabled={disabled || busy}
            title="Trigger manually"
          >
            {triggering ? <Spinner /> : (
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            )}
            Trigger
          </button>
        )}

        {/* Remove — for all reminders */}
        <button
          className="remove-btn"
          onClick={() => onRemove(reminder.id)}
          disabled={disabled || busy}
          title="Remove reminder"
        >
          {removing ? <Spinner /> : (
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4h6v2"/>
            </svg>
          )}
          Remove
        </button>
      </div>
    </div>
  );
}
