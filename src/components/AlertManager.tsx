// components/AlertManager.tsx
'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

type AlertType = 'successmsg' | 'errormsg' | 'warningmsg' | 'infomsg';

interface Alert {
  id: string;
  message: string;
  type: AlertType;
  duration?: number;
}

// Kept so any file that imports { useAlert } still works
export const useAlert = () => ({
  showAlert: (message: string, type: AlertType = 'infomsg', duration?: number) =>
    (window as any).showAlert?.(message, type, duration),
});

const getStyle = (type: AlertType) => {
  switch (type) {
    case 'successmsg':
      return 'bg-emerald-700 text-emerald-100 border-emerald-600';
    case 'errormsg':
      return 'bg-red-700 text-red-100 border-red-600';
    case 'warningmsg':
      return 'bg-amber-700 text-amber-100 border-amber-600';
    default:
      return 'bg-slate-800 text-slate-100 border-slate-700';
  }
};

export default function AlertManager() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const counter = useRef(0);

  const removeAlert = useCallback((id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);

  const showAlert = useCallback((message: string, type: AlertType = 'infomsg', duration = 3500) => {
    counter.current += 1;
    const id = `${Date.now()}-${counter.current}`;
    setAlerts(prev => {
      if (prev.some(a => a.message === message && a.type === type)) return prev; // no duplicates
      return [...prev, { id, message, type, duration }].slice(-4);                 // max 4 on screen
    });
    setTimeout(() => removeAlert(id), duration);
  }, [removeAlert]);

  useEffect(() => {
    const w = window as any;
    w.showAlert = showAlert;

    // Show anything that was sent before this component was ready
    const queued: { message: string; type: AlertType; duration?: number }[] = w.__alertQueue || [];
    w.__alertQueue = [];
    queued.forEach(q => showAlert(q.message, q.type, q.duration));

    return () => { delete w.showAlert; };
  }, [showAlert]);

  return (
    <>
      <div
        aria-live="polite"
        className="fixed bottom-6 z-[9999] w-[90%] max-w-sm flex flex-col gap-3 left-1/2 -translate-x-1/2 sm:left-auto sm:right-6 sm:translate-x-0"
      >
        {alerts.map(alert => (
          <div
            key={alert.id}
            role={alert.type === 'errormsg' ? 'alert' : 'status'}
            onClick={() => removeAlert(alert.id)}
            className={`${getStyle(alert.type)} animate-toast px-4 py-3 rounded-2xl border shadow-[0_4px_22px_rgba(0,0,0,0.25)] text-sm font-medium text-center cursor-pointer`}
          >
            {alert.message}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes toast {
          0% { transform: translateY(20px) scale(0.95); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        .animate-toast { animation: toast 0.35s cubic-bezier(0.16, 1, 0.3, 1); }
        @media (prefers-reduced-motion: reduce) { .animate-toast { animation: none; } }
      `}</style>
    </>
  );
}