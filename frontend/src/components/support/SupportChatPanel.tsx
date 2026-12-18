import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../atoms/Button';
import { cn } from '../../utils/cn';
import {
  botReply,
  CHAT_WELCOME,
  nextChatMessageId,
  type ChatMessage,
} from './supportChatbotLogic';

export interface SupportChatPanelProps {
  className?: string;
  /** Unique id prefix for textarea (widget vs embedded) */
  inputId?: string;
  variant?: 'embedded' | 'widget';
  /** When true (widget), focus the input — e.g. after panel opens */
  isOpen?: boolean;
  onClose?: () => void;
}

export function SupportChatPanel({
  className,
  inputId = 'support-chat-input',
  variant = 'embedded',
  isOpen = true,
  onClose,
}: SupportChatPanelProps) {
  const isWidget = variant === 'widget';
  const [messages, setMessages] = useState<ChatMessage[]>([CHAT_WELCOME]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (isWidget && isOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [isWidget, isOpen]);

  const sendMessage = useCallback(() => {
    const text = draft.trim();
    if (!text || typing) return;

    const userMsg: ChatMessage = {
      id: nextChatMessageId(),
      role: 'user',
      text,
      at: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setTyping(true);

    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: nextChatMessageId(),
          role: 'assistant',
          text: botReply(text),
          at: new Date(),
        },
      ]);
      setTyping(false);
      inputRef.current?.focus();
    }, 500);
  }, [draft, typing]);

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <article
      className={cn(
        'pl-support-chat card',
        isWidget && 'pl-support-chat--widget',
        className
      )}
    >
      <header className="pl-support-chat__header card-header">
        <span className="pl-support-chat__header-icon-wrap" aria-hidden>
          <i className="ti ti-message-chatbot pl-support-chat__header-icon" />
        </span>
        <div className="pl-support-chat__header-text">
          <h2 className="pl-support-chat__title">Support assistant</h2>
          <p className="pl-support-chat__subtitle">Quick answers — available 24/7</p>
        </div>
        {onClose && (
          <button
            type="button"
            className="pl-support-chat__close-btn"
            onClick={onClose}
            aria-label="Close chat"
          >
            <i className="ti ti-x" aria-hidden />
          </button>
        )}
      </header>

      <div
        ref={scrollRef}
        className="pl-support-chat__messages pl-scroll-hide"
        role="log"
        aria-live="polite"
      >
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'pl-support-chat__bubble',
              m.role === 'user' ? 'pl-support-chat__bubble--user' : 'pl-support-chat__bubble--bot'
            )}
          >
            <p className="pl-support-chat__bubble-text">{m.text}</p>
            <time className="pl-support-chat__time" dateTime={m.at.toISOString()}>
              {m.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </time>
          </div>
        ))}
        {typing && (
          <div
            className="pl-support-chat__bubble pl-support-chat__bubble--bot pl-support-chat__typing"
            aria-label="Assistant is typing"
          >
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      <form
        className="pl-support-chat__composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
      >
        <div className="pl-support-chat__composer-row">
          <label htmlFor={inputId} className="visually-hidden">
            Message to support assistant
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            className="pl-input pl-textarea pl-support-chat__textarea pl-scroll-hide"
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder="Ask about requisitions, stock, payments…"
            disabled={typing}
            aria-label="Message to support assistant"
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            className="pl-support-chat__send-btn"
            disabled={!draft.trim() || typing}
            aria-label="Send message"
          >
            <i className="ti ti-send" aria-hidden />
            {/* <span className="pl-support-chat__send-label">Send</span> */}
          </Button>
        </div>
        <p className="pl-support-chat__composer-hint mb-0">
          Press Enter to send, Shift+Enter for a new line
        </p>
      </form>
    </article>
  );
}

/** @deprecated Use SupportChatPanel */
export const SupportChatbot = SupportChatPanel;
