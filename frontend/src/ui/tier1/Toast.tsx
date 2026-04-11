'use client';

import React, {
  useEffect,
  useRef,
  useCallback,
  useState,
  createContext,
  useContext,
} from 'react';
import Button from './Button';
import Icon from './Icon';

export type ToastType = 'success' | 'warn' | 'error' | 'info';

export interface ToastData {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
}

export interface ToastContextValue {
  toasts: ToastData[];
  toast: (
    message: string,
    options?: { type?: ToastType; duration?: number }
  ) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx)
    throw new Error('useToast must be used within a ToastManager');
  return ctx;
}

/* ── Individual Toast instance ─────────────────────────────────────── */

interface ToastItemProps {
  data: ToastData;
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

function ToastItem({ data, onDismiss }: ToastItemProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cfg = typeConfig[data.type];

  // Entrance animation
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Auto-dismiss timer
  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => doDismiss(), data.duration);
  }, [data.duration]);

  const doDismiss = useCallback(() => {
    setIsLeaving(true);
    setTimeout(() => onDismiss(data.id), 200);
  }, [data.id, onDismiss]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [resetTimer]);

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
      onMouseEnter={() => {
        if (timerRef.current) clearTimeout(timerRef.current);
      }}
      onMouseLeave={resetTimer}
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

      <p className="flex-1 text-sm text-ink leading-snug">{data.message}</p>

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

/* ── Toast Manager (provider + fixed container) ────────────────────── */

let nextId = 0;

export function ToastManager({ children }: { children?: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastData[]>([]);

  const toast = useCallback(
    (
      message: string,
      options?: { type?: ToastType; duration?: number }
    ) => {
      const id = `toast-${nextId++}`;
      const newToast: ToastData = {
        id,
        message,
        type: options?.type ?? 'info',
        duration: options?.duration ?? 4000,
      };
      setToasts((prev) => [...prev, newToast]);
      return id;
    },
    []
  );

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const ctx: ToastContextValue = { toasts, toast, dismiss, dismissAll };

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      <div className="fixed bottom-6 right-6 z-[300] flex flex-col items-end gap-2 pointer-events-none">
        {[...toasts].reverse().map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem data={t} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
