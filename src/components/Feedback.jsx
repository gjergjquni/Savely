import React from 'react';
const { useEffect, useRef } = React;

export function ToastList({ items, onAction }) {
  if (!items.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {items.map(item => (
        <div key={item.id} className={`toast toast-${item.type}${item.leaving ? ' leaving' : ''}`}>
          <span>{item.message}</span>
          {item.action && <button className="toast-action" type="button" onClick={() => onAction(item)}>{item.action}</button>}
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({ request, onAnswer }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const cancel = event => { event.preventDefault(); onAnswer(false); };
    dialog.addEventListener('cancel', cancel);
    dialog.showModal();
    return () => dialog.removeEventListener('cancel', cancel);
  }, [onAnswer]);

  return (
    <dialog className="dialog dialog-small" ref={ref}>
      <form method="dialog" onSubmit={event => event.preventDefault()}>
        <h2 className="dialog-title">{request.title}</h2>
        <p>{request.message}</p>
        <div className="dialog-actions">
          <button className="btn btn-ghost" type="button" onClick={() => onAnswer(false)}>Cancel</button>
          <button className={`btn ${request.danger === false ? 'btn-primary' : 'btn-danger'}`} type="button" onClick={() => onAnswer(true)}>{request.confirmText || 'Delete'}</button>
        </div>
      </form>
    </dialog>
  );
}
