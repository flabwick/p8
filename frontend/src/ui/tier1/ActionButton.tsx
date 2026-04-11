'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import Button from '@/ui/tier1/Button';

/* ── ActionButton: a multi-state button (idle → loading → active → stopping → idle) ──
 *
 * States:
 *   idle      – shows the idle icon (e.g. refresh), ready to be pressed
 *   loading   – spinner, disabled, shown during the transition into/out of active
 *   active    – shows the active icon (e.g. red stop square), can be pressed to stop
 *   stopping  – spinner, disabled, shown while the parent is finishing up
 *
 * Two usage modes:
 *
 *  1. Semi-controlled (recommended): pass `isActive` + `isLoading` from the parent.
 *     The parent owns the async work and state. The button fires `onTrigger` / `onAbort`
 *     and the parent transitions `isActive`/`isLoading` accordingly.
 *
 *     Flow (trigger):
 *       user clicks → onTrigger() fires  → parent does work → parent sets isActive=true
 *         → button shows loading → loading resolves → button shows active (stop)
 *
 *     Flow (abort):
 *       user clicks stop → onAbort() fires → parent cancels work → parent sets isActive=false
 *         → button shows stopping → stopping resolves → button shows idle (refresh)
 *
 *  2. Fully controlled: pass `state` explicitly. The parent owns everything.
 *     onStateChange fires on every transition.
 *
 *  3. Uncontrolled (standalone): no props. The button cycles through states on its own
 *     with simulated timers. Useful for demos / playgrounds.
 */

export type ActionButtonState = 'idle' | 'loading' | 'active' | 'stopping';

export interface ActionButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className'> {
  /** Current lifecycle state – if provided, the component is fully controlled */
  state?: ActionButtonState;
  /** Called when state changes (all modes) */
  onStateChange?: (state: ActionButtonState) => void;

  /** Whether the "active" (running) phase is engaged.
   *  When set to true from idle → component goes through loading → active.
   *  When set to false from active → component goes through stopping → idle. */
  isActive?: boolean;

  /** External loading override. If not provided, the component auto-manages. */
  isLoading?: boolean;

  /* ── Callbacks (semi-controlled mode) ── */
  /** Called when the user presses the button in idle state.
   *  Parent should begin async work and set isActive=true when ready. */
  onTrigger?: () => void;
  /** Called when the user presses the button in active (stop) state.
   *  Parent should cancel/stop work and set isActive=false when done. */
  onAbort?: () => void;

  /* ── Customisation ── */
  /** Icon shown in idle state (default: refresh arrows) */
  idleIcon?: React.ReactNode;
  /** Icon shown in active/running state (default: red stop square) */
  activeIcon?: React.ReactNode;
  /** Tooltip / aria-label for idle state */
  idleLabel?: string;
  /** Tooltip / aria-label for active state */
  activeLabel?: string;

  /** Duration of the loading phase when entering active (ms). Default 600.
   *  Only used in uncontrolled mode. */
  loadingDuration?: number;
  /** Duration of the stopping phase when leaving active (ms). Default 400.
   *  Only used in uncontrolled mode. */
  stoppingDuration?: number;

  className?: string;
}

const DefaultRefreshIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const DefaultStopIcon = (
  <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="currentColor">
    <rect x="3" y="3" width="10" height="10" rx="1" />
  </svg>
);

export default function ActionButton({
  state: controlledState,
  onStateChange,
  isActive: controlledActive,
  isLoading: controlledLoading,
  onTrigger,
  onAbort,
  idleIcon = DefaultRefreshIcon,
  activeIcon = DefaultStopIcon,
  idleLabel = 'Refresh',
  activeLabel = 'Stop',
  loadingDuration = 600,
  stoppingDuration = 400,
  className = '',
  disabled,
  ...rest
}: ActionButtonProps) {
  const isFullyControlled = controlledState !== undefined;
  const isSemiControlled = !isFullyControlled && controlledActive !== undefined;

  // Internal state for uncontrolled mode
  const [internalState, setInternalState] = useState<ActionButtonState>('idle');
  const [internalLoading, setInternalLoading] = useState(false);

  const state = isFullyControlled ? controlledState : internalState;
  const isLoading = controlledLoading ?? internalLoading;

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const scheduleTimer = useCallback((ms: number) => {
    return new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, ms);
      timersRef.current.push(timer);
    });
  }, []);

  // ── Respond to external isActive changes (semi-controlled mode) ──
  const prevActiveRef = useRef<boolean | undefined>(controlledActive);
  useEffect(() => {
    if (!isSemiControlled || isFullyControlled) return;
    if (controlledActive === prevActiveRef.current) return;
    prevActiveRef.current = controlledActive;

    if (controlledActive && state === 'idle') {
      // Parent triggered active: idle → loading → active
      setInternalLoading(true);
      setInternalState('loading');
      onStateChange?.('loading');
      scheduleTimer(loadingDuration).then(() => {
        setInternalLoading(false);
        setInternalState('active');
        onStateChange?.('active');
      });
    } else if (!controlledActive && state === 'active') {
      // Parent deactivated: active → stopping → idle
      setInternalLoading(true);
      setInternalState('stopping');
      onStateChange?.('stopping');
      scheduleTimer(stoppingDuration).then(() => {
        setInternalLoading(false);
        setInternalState('idle');
        onStateChange?.('idle');
      });
    }
  }, [controlledActive, state, isSemiControlled, isFullyControlled, loadingDuration, stoppingDuration, scheduleTimer, onStateChange]);

  // ── Click handler ──
  const handleClick = useCallback(() => {
    if (isFullyControlled) {
      // Fully controlled – just notify parent
      if (state === 'idle') {
        onStateChange?.('loading');
      } else if (state === 'active') {
        onStateChange?.('stopping');
      }
      return;
    }

    if (isSemiControlled) {
      // Semi-controlled: fire callbacks, parent owns the state transitions
      if (state === 'idle') {
        onTrigger?.();
      } else if (state === 'active') {
        onAbort?.();
      }
      return;
    }

    // Uncontrolled mode: self-managed cycle
    if (state === 'idle') {
      setInternalLoading(true);
      setInternalState('loading');
      onStateChange?.('loading');
      scheduleTimer(loadingDuration).then(() => {
        setInternalLoading(false);
        setInternalState('active');
        onStateChange?.('active');
      });
    } else if (state === 'active') {
      setInternalLoading(true);
      setInternalState('stopping');
      onStateChange?.('stopping');
      scheduleTimer(stoppingDuration).then(() => {
        setInternalLoading(false);
        setInternalState('idle');
        onStateChange?.('idle');
      });
    }
  }, [state, isFullyControlled, isSemiControlled, loadingDuration, stoppingDuration, scheduleTimer, onStateChange, onTrigger, onAbort]);

  // Determine what to render
  const isDisabled = disabled || isLoading || state === 'loading' || state === 'stopping';
  const showSpinner = isLoading || state === 'loading' || state === 'stopping';
  const showActiveIcon = state === 'active' && !showSpinner;

  return (
    <Button
      size="icon-sm"
      variant="secondary"
      isLoading={showSpinner}
      disabled={isDisabled}
      onClick={handleClick}
      aria-label={state === 'active' ? activeLabel : idleLabel}
      title={state === 'active' ? activeLabel : idleLabel}
      className={[
        'action-button',
        `action-button--${state}`,
        showActiveIcon ? 'action-button--stop' : '',
        'transition-all duration-200 ease-in-out',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {!showSpinner && showActiveIcon && (
        <span className="inline-flex items-center justify-center text-red-500 hover:text-red-600 transition-colors duration-150">
          {activeIcon}
        </span>
      )}
      {!showSpinner && !showActiveIcon && (
        <span className="inline-flex items-center justify-center transition-transform duration-200">
          {idleIcon}
        </span>
      )}
    </Button>
  );
}
