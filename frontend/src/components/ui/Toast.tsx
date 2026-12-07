import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from './Icon';

export type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  message: string;
  tone: ToastTone;
  id: string;
}

const TOAST_EVENT = 'socialpredict:toast';
const DURATION_MS = 6000;

// Page-level confirmations. Rendered outside #root so they stay readable while a dialog makes #root inert.
export const toast = (message: string, { tone = 'success' }: { tone?: ToastTone } = {}) => {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, tone, id: `${Date.now()}-${Math.random()}` } }));
};

const TONES: Record<string, { icon: string; className: string }> = {
  success: { icon: 'check', className: 'text-yes' },
  error: { icon: 'alert', className: 'text-no' },
  info: { icon: 'info', className: 'text-info' },
};

export const ToastHost = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = useCallback((id: string) => setItems((list) => list.filter((t) => t.id !== id)), []);

  useEffect(() => {
    const onToast = (event: Event) => {
      const item = (event as CustomEvent<ToastItem>).detail;
      setItems((list) => [...list.slice(-2), item]);
      window.setTimeout(() => dismiss(item.id), DURATION_MS);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [dismiss]);

  return createPortal(
    <div
      role='status'
      aria-live='polite'
      className='pointer-events-none fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-toast flex flex-col items-center gap-2 md:inset-x-auto md:bottom-6 md:right-6 md:items-end'
    >
      {items.map((t) => {
        const tone = TONES[t.tone] || TONES.info;
        return (
          <div
            key={t.id}
            className='pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border border-border-subtle bg-surface-2 py-3 pl-4 pr-2 text-body-sm text-fg shadow-overlay motion-safe:animate-[sp-rise_180ms_ease-out]'
          >
            <Icon name={tone.icon} size={18} className={`mt-0.5 shrink-0 ${tone.className}`} />
            <p className='min-w-0 flex-1 wrap-anywhere'>{t.message}</p>
            <button
              type='button'
              onClick={() => dismiss(t.id)}
              className='-my-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-fg-muted hover:bg-surface-3 hover:text-fg'
              aria-label='Dismiss'
            >
              <Icon name='close' size={16} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body
  );
};
