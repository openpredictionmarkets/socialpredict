import React, { useEffect, useId, useRef } from 'react';
import ReactDOM from 'react-dom';
import Icon from './Icon';
import type { ReactNode, RefObject } from 'react';

interface DialogProps {
  open: boolean;
  onClose?: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'dialog' | 'sheet';
  initialFocusRef?: RefObject<HTMLElement | null>;
  hideTitle?: boolean;
  className?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const portalTarget = () => document.getElementById('modal-root') || document.body;

/**
 * Modal dialog following the APG pattern: labelled, focus moves in, Tab is trapped,
 * Escape and scrim close it, focus returns to the trigger and the app behind is inert.
 * variant="sheet" renders as a bottom sheet below the md breakpoint.
 */
const Dialog = ({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  variant = 'dialog',
  initialFocusRef,
  hideTitle = false,
  className = '',
}: DialogProps) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const trigger = document.activeElement as HTMLElement | null;
    const app = document.getElementById('root');
    app?.setAttribute('inert', '');
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    const focusFirst = () => {
      const target = initialFocusRef?.current || panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) || panelRef.current;
      target?.focus({ preventScroll: true });
    };
    const frame = requestAnimationFrame(focusFirst);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const nodes = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (nodes.length === 0) {
        event.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown, true);
      app?.removeAttribute('inert');
      document.body.style.overflow = overflow;
      if (trigger && typeof trigger.focus === 'function') trigger.focus({ preventScroll: true });
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const widths = { sm: 'md:max-w-sm', md: 'md:max-w-md', lg: 'md:max-w-xl', xl: 'md:max-w-3xl' };
  const isSheet = variant === 'sheet';

  return ReactDOM.createPortal(
    <div className={`fixed inset-0 z-dialog flex ${isSheet ? 'items-end md:items-center' : 'items-end sm:items-center'} justify-center`}>
      <div
        className='absolute inset-0 animate-[sp-fade_200ms_ease-out]'
        style={{ background: 'rgb(var(--scrim))' }}
        onClick={() => onCloseRef.current?.()}
        aria-hidden='true'
      />
      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={`relative flex w-full ${widths[size]} max-h-[90dvh] flex-col border border-border-subtle bg-surface-1 text-fg shadow-overlay
          rounded-t-3xl sm:rounded-3xl ${isSheet ? 'md:rounded-3xl' : ''} sm:m-4 animate-[sp-rise_280ms_cubic-bezier(0.2,0,0,1)] focus:outline-none ${className}`}
      >
        <div className='flex items-start justify-between gap-4 px-5 pt-5 pb-3 sm:px-6'>
          <div className='min-w-0 flex-1'>
            <h2 id={titleId} className={hideTitle ? 'sr-only' : 'text-[1.125rem] font-bold tracking-[-0.01em] text-fg wrap-anywhere'}>
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className='mt-1 text-body-sm text-fg-muted wrap-anywhere'>
                {description}
              </p>
            )}
          </div>
          <button
            type='button'
            onClick={() => onCloseRef.current?.()}
            className='-mr-2 -mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg'
            aria-label='Close'
          >
            <Icon name='close' />
          </button>
        </div>
        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6 sm:pb-6'>{children}</div>
        {footer && <div className='border-t border-border-subtle px-5 py-3 pb-safe'>{footer}</div>}
      </div>
    </div>,
    portalTarget()
  );
};

export default Dialog;
