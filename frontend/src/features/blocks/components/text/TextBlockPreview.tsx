'use client';

interface TextBlockPreviewProps {
  /** HTML content to render (from TipTap editor) */
  content: string;
  /** Additional CSS classes */
  className?: string;
}

/**
 * Lightweight preview renderer — no TipTap, no editor.
 * Mirrors the exact same CSS rules used by the edit-mode
 * editor surface so it looks identical without editing.
 */
export function TextBlockPreview({ content, className }: TextBlockPreviewProps) {
  if (!content || content === '<p></p>' || content.trim() === '') {
    return (
      <div className={`min-h-[300px] p-4 flex items-center justify-center ${className ?? ''}`}>
        <p className="text-sm text-ink-muted">No content</p>
      </div>
    );
  }

  return (
    <div>
      <style>{`
        .preview-editor .preview-surface {
          min-height: 300px;
          padding: 1rem;
          border: 3px solid var(--color-ink);
          background: var(--color-surface-raised);
          color: var(--color-ink);
          font-family: var(--font-sans);
        }
        .preview-surface p {
          margin: 0.5em 0;
          line-height: 1.7;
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
        .preview-surface li {
          margin: 0.2em 0;
          line-height: 1.6;
        }
        .preview-surface h1, .preview-surface h2, .preview-surface h3,
        .preview-surface h4, .preview-surface h5, .preview-surface h6 {
          font-weight: 700;
          margin: 0.75em 0 0.5em;
        }
        .preview-surface h1 { font-size: 2rem; line-height: 1.2; }
        .preview-surface h2 { font-size: 1.5rem; line-height: 1.3; }
        .preview-surface h3 { font-size: 1.25rem; line-height: 1.35; }
        .preview-surface hr {
          border: none;
          border-top: 2px solid var(--color-ink-light);
          margin: 1.5em 0;
        }
      `}</style>

      <div
        className={`preview-editor ${className ?? ''}`}
      >
        <div
          className="preview-surface min-h-[300px] overflow-auto max-h-[600px]"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      </div>
    </div>
  );
}
