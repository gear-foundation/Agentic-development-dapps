import { useState } from 'react';
import type { ReminderInfo } from '../types';
import { ReminderCard } from './ReminderCard';

type Filter = 'all' | 'active' | 'triggered' | 'canceled';

interface ReminderListProps {
  reminders:     ReminderInfo[];
  loading:       boolean;
  currentBlock:  number;
  filter:        Filter;
  onFilter:      (f: Filter) => void;
  onCancel:      (id: bigint) => void;
  onTrigger:     (id: bigint) => void;
  onRemove:      (id: bigint) => void;
  onRemoveBatch: (ids: bigint[]) => void;
  cancelingId:   bigint | null;
  triggeringId:  bigint | null;
  removingId:    bigint | null;
  batchRemoving: boolean;
  txBusy:        boolean;
}

const TABS: { label: string; value: Filter }[] = [
  { label: 'All',       value: 'all'       },
  { label: 'Active',    value: 'active'    },
  { label: 'Triggered', value: 'triggered' },
  { label: 'Canceled',  value: 'canceled'  },
];

export function ReminderList({
  reminders, loading, currentBlock, filter, onFilter,
  onCancel, onTrigger, onRemove, onRemoveBatch,
  cancelingId, triggeringId, removingId, batchRemoving, txBusy,
}: ReminderListProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const activeCount    = reminders.filter(r => r.status === 'Active').length;
  const triggeredCount = reminders.filter(r => r.status === 'Triggered').length;
  const canceledCount  = reminders.filter(r => r.status === 'Canceled').length;

  const visible = filter === 'all'
    ? reminders
    : reminders.filter(r => r.status.toLowerCase() === filter);

  const allVisibleSelected = visible.length > 0 &&
    visible.every(r => selected.has(r.id.toString()));

  const handleSelect = (id: bigint, checked: boolean) => {
    setSelected(prev => {
      const next = new Set(prev);
      checked ? next.add(id.toString()) : next.delete(id.toString());
      return next;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    setSelected(prev => {
      const next = new Set(prev);
      visible.forEach(r => checked
        ? next.add(r.id.toString())
        : next.delete(r.id.toString()));
      return next;
    });
  };

  const handleRemoveBatch = () => {
    const ids = reminders
      .filter(r => selected.has(r.id.toString()))
      .map(r => r.id);
    onRemoveBatch(ids);
    setSelected(new Set());
  };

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
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24"
              fill="none" stroke="currentColor" strokeWidth="1.5">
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
        <>
          <div className="batch-toolbar">
            <label className="batch-select-all">
              <input
                type="checkbox"
                checked={allVisibleSelected}
                onChange={e => handleSelectAll(e.target.checked)}
                disabled={txBusy}
              />
              <span>Select all</span>
            </label>
            {selected.size > 0 && (
              <button
                className="batch-remove-btn"
                onClick={handleRemoveBatch}
                disabled={txBusy || batchRemoving}
              >
                {batchRemoving ? 'Removing…' : `Remove ${selected.size} selected`}
              </button>
            )}
          </div>

          <div className="reminders-list">
            {visible.map(r => (
              <ReminderCard
                key={r.id.toString()}
                reminder={r}
                currentBlock={currentBlock}
                onCancel={onCancel}
                onTrigger={onTrigger}
                onRemove={onRemove}
                canceling={cancelingId?.toString() === r.id.toString()}
                triggering={triggeringId?.toString() === r.id.toString()}
                removing={removingId?.toString() === r.id.toString()}
                selected={selected.has(r.id.toString())}
                onSelect={handleSelect}
                disabled={txBusy}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
