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
