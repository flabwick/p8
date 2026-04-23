'use client';

import { useEffect, useRef, useCallback, useMemo } from 'react';

interface TextBlockPreviewProps {
  /** HTML content to render (from TipTap editor) */
  content: string;
  /** Additional CSS classes */
  className?: string;
  onReorderClick?: () => void;
  onDoubleClick?: () => void;
}

/**
 * Transform TipTap-serialized headings into the collapsible heading structure.
 * TipTap outputs <h1 data-level="1" data-folded="false">...</h1>
 * We need: <div class="collapsible-heading-wrapper" data-level="1" data-folded="false">
 *            <div class="collapsible-heading-row">
 *              <button class="fold-chevron" data-fold-toggle>...</button>
 *              <div class="heading-content">...original content...</div>
 *              <span class="heading-level-marker">H1</span>
 *              <div class="heading-options"><button class="heading-dots-btn" data-fold-toggle>...</button></div>
 *            </div>
 *          </div>
 */
function transformCollapsibleHeadings(html: string): string {
  if (!html) return html;

  // Match h1-h6 elements with data-level attribute
  const headingRegex = /<(h[1-6])(\s[^>]*)?>([\s\S]*?)<\/\1>/gi;

  return html.replace(headingRegex, (match, tag, attrs, innerContent) => {
    const levelMatch = tag.match(/h(\d)/i);
    const level = levelMatch ? parseInt(levelMatch[1], 10) : 1;

    // Extract folded state from attrs
    const foldedMatch = attrs ? attrs.match(/data-folded=["']([^"']*)["']/i) : null;
    const isFolded = foldedMatch ? foldedMatch[1] === 'true' : false;

    return `<div class="collapsible-heading-wrapper" data-level="${level}" data-folded="${isFolded}">` +
      `<div class="collapsible-heading-row">` +
      `<button type="button" class="fold-chevron" data-fold-toggle title="${isFolded ? 'Expand' : 'Collapse'}">` +
      `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>` +
      `</button>` +
      `<div class="heading-content">${innerContent}</div>` +
      `<span class="heading-level-marker">H${level}</span>` +
      `<div class="heading-options">` +
      `<button type="button" class="heading-dots-btn" data-fold-toggle title="${isFolded ? 'Expand' : 'Collapse'}">` +
      `<svg viewBox="0 0 24 24" fill="currentColor">` +
      `<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>` +
      `</svg>` +
      `</button>` +
      `</div>` +
      `</div>` +
      `</div>`;
  });
}

/**
 * Lightweight preview renderer — no TipTap, no editor.
 * Mirrors the exact same CSS rules used by the edit-mode
 * editor surface so it looks identical without editing.
 * Supports collapsible headings with fold/unfold functionality.
 */
export function TextBlockPreview({ content, className, onReorderClick, onDoubleClick }: TextBlockPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Transform the HTML to include collapsible heading structure
  const transformedHtml = useMemo(() => transformCollapsibleHeadings(content), [content]);

  const handleFoldToggle = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const btn = target.closest('[data-fold-toggle]') || target.closest('.fold-chevron') || target.closest('.heading-dots-btn');
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();
    
    const wrapper = target.closest('.collapsible-heading-wrapper');
    if (!wrapper) return;

    const isFolded = wrapper.getAttribute('data-folded') === 'true';
    const newFolded = !isFolded;
    wrapper.setAttribute('data-folded', newFolded.toString());

    // Hide/show content between this heading and the next heading of same or higher level
    const container = containerRef.current;
    if (!container) return;

    const level = parseInt(wrapper.getAttribute('data-level') || '1', 10);
    let current = wrapper.nextElementSibling;
    
    while (current) {
      // Check if we hit another heading of same or higher level
      if (current.classList.contains('collapsible-heading-wrapper')) {
        const siblingLevel = parseInt(current.getAttribute('data-level') || '1', 10);
        if (siblingLevel <= level) break;
      }
      
      // Toggle visibility
      if (current instanceof HTMLElement) {
        current.style.display = newFolded ? 'none' : '';
      }
      
      current = current.nextElementSibling;
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    container.addEventListener('click', handleFoldToggle);
    return () => container.removeEventListener('click', handleFoldToggle);
  }, [handleFoldToggle]);

  if (!content || content === '<p></p>' || content.trim() === '') {
    return (
      <div className={`p-4 flex items-center justify-center ${className ?? ''}`}>
        <p className="text-sm text-ink-muted">No content</p>
      </div>
    );
  }

  return (
    <div>
      <style>{`
        .preview-editor .preview-surface {
          padding: 1rem;
          background: var(--color-surface-raised);
          color: var(--color-ink);
          font-family: var(--font-sans);
        }
        .preview-surface p {
          margin: 0;
          line-height: 1.7;
          min-height: 1.7em;
        }
        .preview-surface p:not(:last-child) {
          margin-bottom: 0.5em;
        }
        .preview-surface strong { font-weight: 700; }
        .preview-surface em { font-style: italic; }
        .preview-surface u { text-decoration: underline; }
        .preview-surface blockquote {
          border-left: 4px solid var(--color-primary);
          padding-left: 1em;
          margin: 0.5em 0;
          font-style: italic;
          background: color-mix(in srgb, var(--color-primary) 8%, transparent);
          border-radius: 0 0.5rem 0.5rem 0;
        }
        .preview-surface ul, .preview-surface ol {
          margin: 0.5em 0;
          padding-left: 1.5em;
        }
        .preview-surface ul { list-style-type: disc; }
        .preview-surface ol { list-style-type: decimal; }
        .preview-surface li {
          margin: 0.2em 0;
          line-height: 1.6;
        }
        .preview-surface li::marker {
          color: var(--color-ink, inherit);
        }
        .preview-surface hr {
          border: none;
          border-top: 2px solid var(--color-ink-light);
          margin: 1.5em 0;
        }

        /* Collapsible heading styles matching edit mode */
        .preview-surface .collapsible-heading-wrapper {
          position: relative;
          margin: 0.75em 0 0.5em;
        }
        .preview-surface .collapsible-heading-row {
          display: flex;
          align-items: center;
          gap: 0.4em;
          padding: 0.4em 0.6em;
          border: 2px solid var(--color-ink);
          border-radius: 0;
          background: var(--color-surface-raised);
          transition: box-shadow 0s steps(1);
        }
        .preview-surface .collapsible-heading-row:hover {
          box-shadow: 2px 2px 0 0 var(--color-ink);
        }
        .preview-surface .fold-chevron {
          color: var(--color-ink-muted);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 1.5rem;
          width: 1.5rem;
          border-radius: 0.125rem;
          transition: color 0.15s, background-color 0.15s;
          flex-shrink: 0;
          margin-top: 0.1em;
        }
        .preview-surface .fold-chevron:hover {
          color: var(--color-ink);
          background: var(--color-state-hover);
        }
        .preview-surface .fold-chevron svg {
          height: 1rem;
          width: 1rem;
          transition: transform 0.15s;
        }
        .preview-surface .collapsible-heading-wrapper[data-folded="true"] .fold-chevron svg {
          transform: rotate(-90deg);
        }
        .preview-surface .heading-content {
          flex: 1;
          min-width: 0;
        }
        .preview-surface .heading-content > * {
          margin: 0 !important;
          padding: 0 !important;
          border: none !important;
          background: transparent !important;
        }
        .preview-surface .heading-level-marker {
          color: var(--color-ink-light);
          background: var(--color-surface-deep);
          border: 1px solid var(--color-ink-light);
          opacity: 0.6;
          transition: opacity 0.15s ease;
          margin-left: auto;
          font-size: 0.55em;
          font-weight: 700;
          letter-spacing: 0.05em;
          padding: 0.05em 0.25em;
          border-radius: 0.125rem;
          flex-shrink: 0;
        }
        .preview-surface .collapsible-heading-row:hover .heading-level-marker {
          opacity: 0.9;
        }
        .preview-surface .heading-options {
          position: relative;
          flex-shrink: 0;
          margin-top: 0.15em;
        }
        .preview-surface .heading-dots-btn {
          color: var(--color-ink-light);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 1.5rem;
          width: 1.5rem;
          border-radius: 0.125rem;
          transition: color 0.15s, background-color 0.15s;
        }
        .preview-surface .heading-dots-btn:hover {
          color: var(--color-ink);
          background: var(--color-state-hover);
        }
        .preview-surface .heading-dots-btn svg {
          height: 0.875rem;
          width: 0.875rem;
        }

        /* Heading level sizes */
        .preview-surface .collapsible-heading-wrapper[data-level="1"] .heading-content {
          font-size: 2rem;
          font-weight: 800;
          line-height: 1.2;
          letter-spacing: -0.025em;
        }
        .preview-surface .collapsible-heading-wrapper[data-level="2"] .heading-content {
          font-size: 1.5rem;
          font-weight: 700;
          line-height: 1.3;
          letter-spacing: -0.015em;
        }
        .preview-surface .collapsible-heading-wrapper[data-level="3"] .heading-content {
          font-size: 1.25rem;
          font-weight: 600;
          line-height: 1.35;
        }
        .preview-surface .collapsible-heading-wrapper[data-level="4"] .heading-content {
          font-size: 1.125rem;
          font-weight: 600;
          line-height: 1.4;
        }
        .preview-surface .collapsible-heading-wrapper[data-level="5"] .heading-content {
          font-size: 1rem;
          font-weight: 600;
          line-height: 1.45;
        }
        .preview-surface .collapsible-heading-wrapper[data-level="6"] .heading-content {
          font-size: 0.875rem;
          font-weight: 600;
          line-height: 1.5;
        }

        /* Folded content ellipsis */
        .preview-surface .folded-ellipsis {
          color: var(--color-ink-muted);
          font-weight: 700;
          letter-spacing: 0.1em;
          opacity: 0.65;
          cursor: pointer;
          transition: opacity 0.1s ease;
          margin-left: 0.1em;
          display: inline;
        }
        .preview-surface .folded-ellipsis:hover {
          opacity: 1;
        }
      `}</style>

      <div
        className={`preview-editor ${className ?? ''}`}
      >
        <div
          ref={containerRef}
          className="preview-surface"
          onDoubleClick={onDoubleClick}
          dangerouslySetInnerHTML={{ __html: transformedHtml }}
        />
      </div>
    </div>
  );
}
