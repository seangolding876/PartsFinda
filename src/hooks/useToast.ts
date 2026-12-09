// hooks/useToast.ts
'use client';

import { useCallback } from 'react';

type AlertType = 'successmsg' | 'errormsg' | 'warningmsg' | 'infomsg';

export const useToast = () => {
  const showToast = useCallback((message: string, type: AlertType = 'infomsg', duration = 5000) => {
    if (typeof window === 'undefined') return;
    const w = window as any;

    if (typeof w.showAlert === 'function') {
      w.showAlert(message, type, duration);
    } else {
      // AlertManager is not ready yet: keep the message and show it as a toast
      // as soon as AlertManager mounts. No browser alert().
      w.__alertQueue = w.__alertQueue || [];
      w.__alertQueue.push({ message, type, duration });
    }
  }, []);

  const successmsg = useCallback((message: string, duration = 5000) => showToast(message, 'successmsg', duration), [showToast]);
  const errormsg = useCallback((message: string, duration = 5000) => showToast(message, 'errormsg', duration), [showToast]);
  const warningmsg = useCallback((message: string, duration = 5000) => showToast(message, 'warningmsg', duration), [showToast]);
  const infomsg = useCallback((message: string, duration = 5000) => showToast(message, 'infomsg', duration), [showToast]);

  return { showToast, successmsg, errormsg, warningmsg, infomsg };
};