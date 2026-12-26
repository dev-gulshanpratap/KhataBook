import { AlertIcon, CheckCircleIcon, CloseIcon } from './Icons.jsx';

export default function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isOk = toast.type === 'ok';

  return (
    <div className="toast-container no-print" role="status" aria-live="polite">
      <div className={`toast ${isOk ? 'toast-ok' : 'toast-err'}`}>
        {isOk ? <CheckCircleIcon size={17} /> : <AlertIcon size={17} />}
        <span>{toast.msg}</span>
        <button className="toast-close" onClick={onDismiss} aria-label="Dismiss notification">
          <CloseIcon size={14} />
        </button>
      </div>
    </div>
  );
}
