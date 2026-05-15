import { useState, useEffect, useCallback } from 'react';

let toastId = 0;
let addToastExternal = null;

export const toast = {
  success: (message) => addToastExternal?.({ id: ++toastId, type: 'success', message }),
  error: (message) => addToastExternal?.({ id: ++toastId, type: 'error', message }),
  warning: (message) => addToastExternal?.({ id: ++toastId, type: 'warning', message }),
  info: (message) => addToastExternal?.({ id: ++toastId, type: 'info', message }),
};

const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((t) => {
    setToasts((prev) => [...prev, t]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== t.id));
    }, 4000);
  }, []);

  useEffect(() => {
    addToastExternal = addToast;
    return () => { addToastExternal = null; };
  }, [addToast]);

  const colors = {
    success: { bg: '#dcfce7', color: '#166534', icon: '✓' },
    error: { bg: '#fee2e2', color: '#991b1b', icon: '✕' },
    warning: { bg: '#fef3c7', color: '#92400e', icon: '⚠' },
    info: { bg: '#dbeafe', color: '#1e40af', icon: 'ℹ' },
  };

  if (!toasts.length) return null;

  return (
    <div style={{
      position: 'fixed', top: 20, right: 20, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8,
      maxWidth: 380,
    }}>
      {toasts.map((t) => {
        const c = colors[t.type] || colors.info;
        return (
          <div key={t.id} style={{
            backgroundColor: c.bg, color: c.color,
            padding: '12px 16px', borderRadius: 8,
            boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            display: 'flex', alignItems: 'center', gap: 10,
            fontSize: 14, animation: 'slideIn 0.3s ease',
          }}>
            <span style={{ fontWeight: 700, fontSize: 16 }}>{c.icon}</span>
            <span>{t.message}</span>
          </div>
        );
      })}
      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </div>
  );
};

export default ToastContainer;