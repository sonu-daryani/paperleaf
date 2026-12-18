import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { SupportChatPanel } from './SupportChatPanel';

/**
 * Global floating support chat — FAB in the bottom-right corner on every layout page.
 */
export function FloatingSupportChat() {
  const [open, setOpen] = useState(false);
  const widgetRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);
  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (!widgetRef.current?.contains(e.target as Node)) {
        close();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, close]);

  return (
    <div
      ref={widgetRef}
      className={cn('pl-chat-widget', open && 'pl-chat-widget--open')}
      aria-live="polite"
    >
      {open && (
        <button
          type="button"
          className="pl-chat-widget__backdrop"
          aria-label="Close chat"
          onClick={close}
        />
      )}

      <div
        id="floating-support-chat-panel"
        className="pl-chat-widget__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Support assistant chat"
        aria-hidden={!open}
      >
        <SupportChatPanel
          variant="widget"
          inputId="floating-support-chat-input"
          isOpen={open}
          onClose={close}
        />
      </div>

      <button
        type="button"
        className={cn('pl-chat-widget__fab', open && 'pl-chat-widget__fab--open')}
        onClick={toggle}
        aria-expanded={open}
        aria-controls="floating-support-chat-panel"
        title={open ? 'Close support chat' : 'Open support chat'}
      >
        <i
          className={cn('ti', open ? 'ti-x' : 'ti-message-chatbot')}
          aria-hidden
        />
        <span className="visually-hidden">
          {open ? 'Close support chat' : 'Open support chat'}
        </span>
      </button>
    </div>
  );
}
