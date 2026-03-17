import { useEffect } from 'react';
import type { ToastEntry } from '../types';

interface ToastProps {
  toasts: ToastEntry[];
  onRemove: (id: number) => void;
}

function ToastIcon({ type }: { type: ToastEntry['type'] }) {
  if (type === 'success') return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  );
  if (type === 'error') return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="8" x2="12" y2="12"/>
      <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  );
  return (
    <svg className="toast-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  );
}

function SingleToast({ toast, onRemove }: { toast: ToastEntry; onRemove: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  const title = toast.type === 'success' ? 'Success'
    : toast.type === 'error' ? 'Error'
    : 'Info';

  return (
    <div className={`toast ${toast.type}`}>
      <ToastIcon type={toast.type} />
      <div className="toast-body">
        <div className="toast-title">{title}</div>
        <div className="toast-msg">{toast.message}</div>
      </div>
      <button className="toast-close" onClick={() => onRemove(toast.id)}>×</button>
      <div className="toast-progress">
        <div className="toast-progress-fill" />
      </div>
    </div>
  );
}

export function Toast({ toasts, onRemove }: ToastProps) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <SingleToast key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  );
}
