import React from 'react';
import { Icon } from '../../../components/Icon.jsx';
const { useRef, useEffect } = React;

export function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dlg = ref.current;
    dlg.showModal();
    const handleCancel = e => { e.preventDefault(); onClose(); };
    dlg.addEventListener('cancel', handleCancel); // Escape key
    return () => dlg.removeEventListener('cancel', handleCancel); // cleanup
  }, [onClose]);

  return (
    <dialog className="dialog" ref={ref} aria-label={title}>
      <div className="dialog-body">
        <div className="dialog-head">
          <h2 className="dialog-title">{title}</h2>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Close"><Icon name="i-close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
