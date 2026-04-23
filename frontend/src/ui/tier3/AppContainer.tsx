'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { useUIStore } from '@/stores/uiStore';

/* ── Icon SVG ────────────────────────────────────────────────── */

const PlusIcon = (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);

const OVERLAY_BREAKPOINT = 768;

/* ── Hook ────────────────────────────────────────────────────── */

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);

    const listener = (e: MediaQueryListEvent) => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);

  return matches;
}

/* ── Types ──────────────────────────────────────────────────── */

export interface AppContainerProps {
  /** Favicon / logo icon — also acts as expand button when collapsed */
  favicon?: React.ReactNode;
  /** Header content (right side, visible when sidebar is open in wide mode) */
  headerRight?: React.ReactNode;
  /** Header content shown on the right when sidebar is collapsed */
  headerCollapsed?: React.ReactNode;
  /** Sidebar content */
  sidebar?: React.ReactNode;
  /** Main panel content */
  children?: React.ReactNode;
  /** Initial sidebar width in pixels */
  initialSidebarWidth?: number;
  /** Minimum sidebar width in pixels */
  minSidebarWidth?: number;
  /** Maximum sidebar width in pixels */
  maxSidebarWidth?: number;
  /** Initial sidebar collapsed state */
  defaultCollapsed?: boolean;
  /** Margin around the main panel in pixels. Scales responsively with viewport size. */
  mainMargin?: number;
  /** Additional class names for the root container */
  className?: string;
  /** Additional class names for the header */
  headerClassName?: string;
  /** Additional class names for the sidebar */
  sidebarClassName?: string;
  /** Additional class names for the main panel */
  mainClassName?: string;
  /** Called when the new-canvas [+] button is clicked */
  onNewCanvas?: () => void;
}

/* ── Component ───────────────────────────────────────────────── */

/**
 * AppContainer — full-screen application shell with header,
 * collapsible sidebar, and main content area.
 *
 * Two layout modes (switches at 768px):
 *
 * **Wide (≥768px) — Fixed sidebar**
 * - Sidebar sits as a fixed column, pushing main content right
 * - Drag the right edge to resize
 * - Collapse hides it; header shows favicon (expand) + [+]
 *
 * **Narrow (<768px) — Overlay sidebar**
 * - Sidebar floats on top of main content as a slide-out overlay
 * - No drag-to-resize
 * - Dark backdrop behind sidebar; tap to dismiss
 * - Favicon in header acts as expand toggle
 */
export default function AppContainer({
  favicon,
  headerRight,
  headerCollapsed,
  sidebar,
  children,
  initialSidebarWidth = 280,
  minSidebarWidth = 200,
  maxSidebarWidth = 480,
  mainMargin = 16,
  className = '',
  headerClassName = '',
  sidebarClassName = '',
  mainClassName = '',
  onNewCanvas,
}: AppContainerProps) {
  const isWide = useMediaQuery(`(min-width: ${OVERLAY_BREAKPOINT}px)`);
  
  const collapsed = useUIStore((state) => state.sidebarCollapsed);
  const setCollapsed = useUIStore((state) => state.setSidebarCollapsed);
  
  const [sidebarWidth, setSidebarWidth] = useState(initialSidebarWidth);
  const [isResizing, setIsResizing] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = React.useRef<HTMLDivElement>(null);

  // Measure container width for responsive margin calculation
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Compute dynamic margin: base mainMargin, scales up to 1.5× at 1400px+
  const dynamicMargin = React.useMemo(() => {
    const base = mainMargin;
    const min = base * 0.5;
    const max = base * 1.5;
    if (containerWidth <= 768) return min;
    if (containerWidth >= 1400) return max;
    const t = (containerWidth - 768) / (1400 - 768); // 0→1
    return Math.round(base + (max - base) * t);
  }, [containerWidth, mainMargin]);

  const handleCollapse = useCallback(() => {
    setCollapsed(true);
  }, [setCollapsed]);

  const handleExpand = useCallback(() => {
    setCollapsed(false);
  }, [setCollapsed]);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsResizing(true);
    },
    []
  );

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = e.clientX;
      if (newWidth >= minSidebarWidth && newWidth <= maxSidebarWidth) {
        setSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, minSidebarWidth, maxSidebarWidth]);

  // Auto-collapse when switching to narrow mode
  useEffect(() => {
    if (!isWide) {
      setCollapsed(true);
    }
  }, [isWide, setCollapsed]);

  const sidebarEl = sidebar && React.isValidElement(sidebar)
    ? React.cloneElement(sidebar as React.ReactElement<{ onCollapse?: () => void }>, {
        onCollapse: handleCollapse,
      })
    : sidebar;

  // ── Derived flags ─────────────────────────────────────────
  const sidebarAbsolute = !isWide || collapsed;
  const sidebarVisible = !collapsed && !!sidebar;

  return (
    <div
      ref={containerRef}
      className={[
        'relative flex w-full h-screen bg-surface overflow-hidden',
        className,
      ].filter(Boolean).join(' ')}
    >
      {/* ── Overlay backdrop (narrow mode only) ── */}
      {!isWide && sidebarVisible && (
        <div
          className="fixed inset-0 z-20 bg-ink/30 cursor-pointer"
          onClick={handleCollapse}
          aria-hidden="true"
        />
      )}

      {/* ── Sidebar ── */}
      {sidebar && (
        <aside
          className={[
            'flex flex-col bg-surface-deep border-r-2 border-r-solid border-r-ink',
            'transition-all duration-200 ease-out',
            sidebarAbsolute
              ? 'fixed top-0 left-0 bottom-0 z-30'
              : 'relative shrink-0',
            !sidebarVisible ? 'w-0 overflow-hidden border-r-0' : '',
            sidebarClassName,
          ].filter(Boolean).join(' ')}
          style={!sidebarVisible ? undefined : { width: sidebarWidth }}
          aria-hidden={!sidebarVisible}
        >
          {/* Sidebar content — includes its own header strip */}
          <div className="flex flex-col w-full h-full min-w-0 flex-1 overflow-hidden">
            {sidebarEl}
          </div>

          {/* Resize handle — wide mode only ── */}
          {isWide && sidebarVisible && (
            <div
              onMouseDown={handleResizeStart}
              className={[
                'absolute top-0 right-0 bottom-0 w-1 cursor-col-resize',
                'hover:bg-primary/30 transition-colors z-10',
                isResizing ? 'bg-primary/50' : '',
              ].filter(Boolean).join(' ')}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sidebar"
            />
          )}
        </aside>
      )}

      {/* ── Content column (header + main) ── */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* ── Header ── */}
        <header
          className={[
            'flex items-center gap-3 shrink-0',
            'bg-surface-raised border-b-2 border-b-solid border-b-ink',
            'min-h-[48px] z-20',
            'py-2.5',
            isWide && sidebar ? (collapsed ? 'px-4' : 'pl-4 pr-4') : 'px-4',
            headerClassName,
          ].filter(Boolean).join(' ')}
        >
          {/* ── Left actions: only show when collapsed ── */}

          {/* Collapsed (wide) OR narrow mode: favicon (expand) + [+] */}
          {(!isWide || collapsed) && sidebar && (
            <>
              {/* Favicon — acts as expand toggle */}
              <button
                type="button"
                onClick={handleExpand}
                className={[
                  'flex items-center gap-2 shrink-0 cursor-pointer',
                  'hover:opacity-70 transition-opacity',
                ].join(' ')}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                {favicon}
              </button>

              {onNewCanvas && (
                <>
                  <div className="w-px h-5 bg-ink-light/30 shrink-0" />
                  <button
                    type="button"
                    onClick={onNewCanvas}
                    className={[
                      'flex items-center justify-center w-8 h-7 shrink-0',
                      'bg-surface-raised border-2 border-solid border-ink',
                      'text-ink-light hover:text-ink hover:bg-state-hover/40',
                      'transition-colors cursor-pointer shadow-hard-sm',
                    ].join(' ')}
                    aria-label="New canvas"
                    title="New canvas"
                  >
                    {PlusIcon}
                  </button>
                </>
              )}

              <div className="w-px h-5 bg-ink-light/30 shrink-0" />
            </>
          )}

          {/* ── Right actions ── */}
          <div className="flex-1" />

          {/* Wide collapsed: extra header content */}
          {collapsed && headerCollapsed && isWide && (
            <div className="flex items-center gap-2">{headerCollapsed}</div>
          )}

          {/* Wide expanded: right side header content */}
          {!collapsed && headerRight && isWide && (
            <div className="flex items-center gap-2">{headerRight}</div>
          )}
        </header>

        {/* ── Main Panel ── */}
        <main
          className={[
            'flex-1 min-w-0 bg-surface',
            'overflow-hidden', // Prevent main from scrolling, let inner div handle it
            mainClassName,
          ].filter(Boolean).join(' ')}
        >
          {/* Responsive margin wrapper */}
          <div
            className={[
              'h-full overflow-auto',
              'scrollbar-thin', // Use thin scrollbar styling
            ].join(' ')}
            style={{ 
              padding: `${dynamicMargin}px`,
              scrollBehavior: 'smooth', // Smooth scrolling behavior
            }}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
