'use client';

import React, {
  useEffect,
  useRef,
  useCallback,
  useState,
} from 'react';
import Button from './Button';
import Icon from './Icon';
import { useUIStore } from '@/stores/uiStore';

export type ToastType = 'success' | 'warn' | 'error' | 'info';

/* ── Individual Toast instance ─────────────────────────────────────── */

interface ToastItemProps {
  id: string;
  message: string;
  type: ToastType;
  onDismiss: (id: string) => void;
}

const typeConfig: Record<
  ToastType,
  { icon: string; dotBg: string; dotBorder: string }
> = {
  success: {
    icon: 'check',
    dotBg: 'bg-pastel-green',
    dotBorder: 'border-ink-muted',
  },
  warn: {
    icon: 'alertTriangle',
    dotBg: 'bg-pastel-yellow',
    dotBorder: 'border-ink-muted',
  },
  error: {
    icon: 'x',
    dotBg: 'bg-pastel-pink',
    dotBorder: 'border-ink-muted',
  },
  info: {
    icon: 'info',
    dotBg: 'bg-pastel-blue',
    dotBorder: 'border-ink-muted',
  },
};

const REST_SHADOW = 3;
const ACTIVE_SHADOW = 0;

function ToastItem({ id, message, type, onDismiss }: ToastItemProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const cfg = typeConfig[type];

  // Entrance animation
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const doDismiss = useCallback(() => {
    setIsLeaving(true);
    setTimeout(() => onDismiss(id), 200);
  }, [id, onDismiss]);

  const restShadow = `${REST_SHADOW}px ${REST_SHADOW}px 0 0 var(--color-ink)`;
  const activeShadow = `${ACTIVE_SHADOW}px ${ACTIVE_SHADOW}px 0 0 var(--color-ink)`;
  const pressTravel = REST_SHADOW - ACTIVE_SHADOW;

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'toast-item',
        isVisible && !isLeaving ? 'toast-visible' : '',
        isLeaving ? 'toast-exit' : '',
        'flex items-center gap-3',
        'px-4 py-3',
        'w-full max-w-sm',
        'border-2 border-solid border-ink-light',
        'bg-surface-raised',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          boxShadow: restShadow,
          '--btn-shadow-active': activeShadow,
          '--btn-travel': `${pressTravel}px`,
        } as React.CSSProperties
      }
    >
      {/* Type indicator: small colored dot + icon */}
      <span
        className={`flex shrink-0 items-center justify-center h-6 w-6 ${cfg.dotBg} border border-solid ${cfg.dotBorder}`}
      >
        <Icon
          name={cfg.icon}
          size="xs"
          className="text-ink"
        />
      </span>

      <p className="flex-1 text-sm text-ink leading-snug">{message}</p>

      <Button
        size="icon-sm"
        variant="ghost"
        icon={<Icon name="x" size="xs" />}
        onClick={() => doDismiss()}
        aria-label="Dismiss toast"
        className="shrink-0 text-ink-light"
      />
    </div>
  );
}

/* ── Connected Toast Manager (uses uiStore) ────────────────────── */

export function useToast() {
  const addToast = useUIStore((state) => state.addToast);
  const toasts = useUIStore((state) => state.toasts);
  const removeToast = useUIStore((state) => state.removeToast);

  const toast = useCallback((text: string, options?: { type?: ToastType; duration?: number }) => {
    addToast(text, options?.type as any);
  }, [addToast]);

  const dismissAll = useCallback(() => {
    toasts.forEach(t => removeToast(t.id));
  }, [toasts, removeToast]);

  return { toast, dismissAll };
}

export function ToastManager({ children }: { children?: React.ReactNode }) {
  const toasts = useUIStore((state) => state.toasts);
  const removeToast = useUIStore((state) => state.removeToast);

  return (
    <>
      {children}
      <div className="fixed bottom-6 right-6 z-[300] flex flex-col items-end gap-2 pointer-events-none">
        {[...toasts].reverse().map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem 
              id={t.id} 
              message={t.text} 
              type={t.type as ToastType} 
              onDismiss={removeToast} 
            />
          </div>
        ))}
      </div>
    </>
  );
}
