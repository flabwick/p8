'use client';

import { useRouter } from 'next/navigation';
import { useState, useRef, useCallback, useEffect } from 'react';
import Button from '@/ui/tier1/Button';
import BlockFrame from '@/ui/tier2/BlockFrame';
import BlockTypesList from '@/ui/tier3/BlockTypesList';
import { MarkdownBlockComponent } from '@/features/blocks/components/markdown';
import { RichTextBlockComponent } from '@/features/blocks/components/rich-text';
import { TextBlockComponent } from '@/features/blocks/components/text';
import { TextBlockStream, type TextBlockStreamHandle } from '@/features/blocks/components/text/TextBlockStream';
import { OpenBlockComponent } from '@/features/blocks/components/open';
import type { MarkdownBlock } from '@/contracts/blocks/markdown';
import type { RichTextBlock } from '@/contracts/blocks/richText';
import type { TextBlock } from '@/contracts/blocks/text';
import type { OpenBlock } from '@/contracts/blocks/open';
import type { ShelfItem } from '@/ui/tier3/Shelf';
import type { LibraryFolder, LibraryItem } from '@/ui/tier3/Library';
import type { BlockTypeInfo } from '@/ui/tier3/BlockTypesList';
import type { BlockFrameState } from '@/ui/tier2/BlockFrame';

const ArrowLeftIcon = (
  <svg className="h-full w-full" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
  </svg>
);

const BLOCK_TYPES: BlockTypeInfo[] = [
  {
    type: 'markdown',
    label: 'Markdown',
    description: 'Rich text content with Markdown formatting. Supports headers, lists, bold, italic, and links.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
      </svg>
    ),
  },
  {
    type: 'rich-text',
    label: 'Rich Text',
    description: 'WYSIWYG text editor with formatting toolbar. Supports bold, italic, headings, lists, and blockquotes.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
      </svg>
    ),
  },
  {
    type: 'maths',
    label: 'Mathematics',
    description: 'Mathematical expressions and equations rendered in LaTeX-style notation.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
      </svg>
    ),
  },
  {
    type: 'input',
    label: 'Input Field',
    description: 'User input fields including text, numbers, email, and password with validation.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>
    ),
  },
  {
    type: 'prompt',
    label: 'Prompt',
    description: 'AI prompt blocks for defining system, user, or assistant role messages.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
      </svg>
    ),
  },
  {
    type: 'code',
    label: 'Code',
    description: 'Syntax-highlighted code blocks with language support and line numbers.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75L22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3l-4.5 16.5" />
      </svg>
    ),
  },
  {
    type: 'html',
    label: 'HTML',
    description: 'Raw HTML content with optional live preview rendering.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
  },
  {
    type: 'file',
    label: 'File',
    description: 'File attachments with URL, name, and MIME type metadata.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.943-10.943A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
      </svg>
    ),
  },
  {
    type: 'function',
    label: 'Function',
    description: 'Function definitions with name, parameters, and return type.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
      </svg>
    ),
  },
  {
    type: 'refresh',
    label: 'Refresh',
    description: 'Auto-refreshing content with configurable intervals and manual refresh control.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
      </svg>
    ),
  },
  {
    type: 'text',
    label: 'Text Editor',
    description: 'Simple WYSIWYG text editor with formatting toolbar. Supports headings, lists, bold, italic, and underline.',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>
    ),
  },
  {
    type: 'open',
    label: 'Open',
    description: 'File browser combining Shelf and Library. Search and open folders and files (no canvases).',
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m-16.5 0a2.25 2.25 0 00-1.883 2.542l.857 6a2.25 2.25 0 002.227 1.932H19.05a2.25 2.25 0 002.227-1.932l.857-6a2.25 2.25 0 00-1.883-2.542m-16.5 0V6A2.25 2.25 0 016 3.75h3.879a1.5 1.5 0 011.06.44l2.122 2.12a1.5 1.5 0 001.06.44H18A2.25 2.25 0 0120.25 9v.776" />
      </svg>
    ),
  },
];

/**
 * Wrapper component that provides a mock block structure for demo purposes.
 * This allows testing the MarkdownBlockComponent with its edit toggle in the playground.
 */
function MarkdownBlockDemo({ content: initialContent }: { content: string }) {
  const [content, setContent] = useState(initialContent);

  const mockBlock: MarkdownBlock = {
    id: 'demo-markdown',
    type: 'markdown',
    payload: { content },
    state: { locked: false, hidden: false, folded: false },
  };

  const handleUpdate = (payload: Partial<MarkdownBlock['payload']>) => {
    if (payload.content !== undefined) {
      setContent(payload.content);
    }
  };

  return (
    <MarkdownBlockComponent
      block={mockBlock}
      onUpdate={handleUpdate}
      onStateToggle={() => {}}
    />
  );
}

/**
 * Wrapper component for Rich Text block demo.
 */
function RichTextBlockDemo({ content: initialContent }: { content: string }) {
  const [content, setContent] = useState(initialContent);

  const mockBlock: RichTextBlock = {
    id: 'demo-rich-text',
    type: 'rich-text',
    payload: { content },
    state: { locked: false, hidden: false, folded: false },
  };

  const handleUpdate = (payload: Partial<RichTextBlock['payload']>) => {
    if (payload.content !== undefined) {
      setContent(payload.content);
    }
  };

  return (
    <RichTextBlockComponent
      block={mockBlock}
      onUpdate={handleUpdate}
      onStateToggle={() => {}}
    />
  );
}

/**
 * Wrapper component for Text block demo.
 */
function TextBlockDemo({ content: initialContent }: { content: string }) {
  const [content, setContent] = useState(initialContent);

  const mockBlock: TextBlock = {
    id: 'demo-text',
    type: 'text',
    payload: { content },
    state: { locked: false, hidden: false, folded: false },
  };

  const handleUpdate = (payload: Partial<TextBlock['payload']>) => {
    if (payload.content !== undefined) {
      setContent(payload.content);
    }
  };

  return (
    <TextBlockComponent
      block={mockBlock}
      onUpdate={handleUpdate}
    />
  );
}

/**
 * Reads sample.md from the public directory and streams it.
 */
async function loadSampleMarkdown(): Promise<string> {
  const res = await fetch('/sample.md');
  if (!res.ok) throw new Error(`Failed to load sample.md (${res.status})`);
  return res.text();
}

// ═══════════════════════════════════════════
// Streaming demo for TextBlock
// ═══════════════════════════════════════════

function TextBlockStreamingDemo() {
  const [status, setStatus] = useState<'idle' | 'streaming' | 'done'>('idle');
  const [stats, setStats] = useState<{ chunks: number; ms: number } | null>(null);
  const [speed, setSpeed] = useState<number>(2);
  const [chunkDelay, setChunkDelay] = useState<number>(50);
  const streamRef = useRef<TextBlockStreamHandle>(null);
  const startTimeRef = useRef(0);
  const chunkCountRef = useRef(0);
  const delayRef = useRef(50);
  delayRef.current = chunkDelay;

  const startStream = useCallback(async () => {
    setStatus('streaming');
    setStats(null);
    chunkCountRef.current = 0;
    startTimeRef.current = performance.now();

    try {
      const content = await loadSampleMarkdown();

      // Build chunks
      const chunks: string[] = [];
      let pos = 0;
      while (pos < content.length) {
        const size = Math.random() < 0.15
          ? Math.min(8, Math.floor(Math.random() * 6) + 3)
          : Math.floor(Math.random() * 3) + 1;
        chunks.push(content.substring(pos, Math.min(pos + size, content.length)));
        pos += size;
      }

      // Feed chunks with configurable timing
      let i = 0;
      function feedNext() {
        if (!streamRef.current) {
          requestAnimationFrame(feedNext);
          return;
        }
        if (i >= chunks.length) {
          streamRef.current.complete();
          return;
        }
        streamRef.current.feed(chunks[i]);
        chunkCountRef.current++;
        i++;
        setTimeout(feedNext, delayRef.current);
      }
      setTimeout(feedNext, 0);
    } catch {
      setStatus('idle');
    }
  }, []);

  const handleComplete = useCallback((html: string) => {
    setStatus('done');
    setStats({
      chunks: chunkCountRef.current,
      ms: Math.round(performance.now() - startTimeRef.current),
    });
  }, []);

  const handleSpeedChange = useCallback((newSpeed: number) => {
    setSpeed(newSpeed);
    streamRef.current?.setSpeed(newSpeed);
  }, []);

  const handleDelayChange = useCallback((newDelay: number) => {
    setChunkDelay(newDelay);
  }, []);

  if (status === 'streaming') {
    return (
      <div>
        <div className="flex items-center gap-2 mb-2 px-1 flex-wrap">
          <div className="flex items-center gap-2 px-2 py-1 rounded-sm bg-primary/10 border border-primary/30">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-xs text-primary">Streaming…</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-ink-muted">
            <span>Speed:</span>
            <span className="tabular-nums">{speed} chars/frame</span>
          </div>
        </div>

        {/* Speed controls */}
        <div className="flex items-center gap-2 mb-3 px-1 flex-wrap">
          <span className="text-xs font-medium text-ink-muted">Typing Speed:</span>
          <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(1)} disabled={speed === 1}>
            1x
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(3)}>
            3x
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(8)}>
            8x
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(20)}>
            20x
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(50)}>
            50x
          </Button>

          <span className="text-xs font-medium text-ink-muted ml-3">Chunk Delay:</span>
          <Button variant="secondary" size="sm" onClick={() => handleDelayChange(0)} disabled={chunkDelay === 0}>
            Instant
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleDelayChange(25)}>
            25ms
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleDelayChange(100)}>
            100ms
          </Button>
          <Button variant="secondary" size="sm" onClick={() => handleDelayChange(500)}>
            500ms
          </Button>
        </div>

        <TextBlockStream ref={streamRef} onComplete={handleComplete} initialCharsPerFrame={speed} />
      </div>
    );
  }

  if (status === 'done') {
    return (
      <div>
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          {stats && (
            <div className="flex items-center gap-2 px-2 py-1 rounded-sm bg-emerald-500/10 border border-emerald-500/30">
              <svg className="h-3.5 w-3.5 text-emerald-500" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
              </svg>
              <span className="text-xs text-emerald-600 tabular-nums">
                {stats.chunks} chunks · {(stats.ms / 1000).toFixed(1)}s @ {speed} chars/frame
              </span>
            </div>
          )}
          <Button variant="secondary" size="sm" onClick={() => setStatus('idle')}>
            Reset
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        <Button variant="primary" size="sm" onClick={startStream}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7z" />
          </svg>
          Stream sample.md
        </Button>
      </div>

      {/* Speed controls (visible before streaming) */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-ink-muted">Typing Speed:</span>
        <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(1)} disabled={speed === 1}>
          1
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(3)}>
          3
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(8)}>
          8
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(20)}>
          20
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleSpeedChange(50)}>
          50
        </Button>
        <span className="text-xs text-ink-muted tabular-nums">({speed} chars/frame)</span>

        <span className="text-xs font-medium text-ink-muted ml-3">Chunk Delay:</span>
        <Button variant="secondary" size="sm" onClick={() => handleDelayChange(0)} disabled={chunkDelay === 0}>
          0ms
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleDelayChange(25)}>
          25ms
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleDelayChange(100)}>
          100ms
        </Button>
        <Button variant="secondary" size="sm" onClick={() => handleDelayChange(500)}>
          500ms
        </Button>
        <span className="text-xs text-ink-muted tabular-nums">({chunkDelay}ms)</span>
      </div>
    </div>
  );
}


const PLACEHOLDER_DEMOS: Record<string, { title: string; children: React.ReactNode }[]> = {
  markdown: [
    {
      title: 'Getting Started Guide',
      children: (
        <MarkdownBlockDemo
          content={`# Welcome to P8

P8 is a **modular block-based UI** system built with React and Next.js.

## Features

- **Composable** — blocks nest inside \`BlockFrame\` containers
- *Extensible* — add new block types easily
- \`type-safe\` — full TypeScript support

## Quick Start

1. Clone the repository
2. Run \`npm install\`
3. Start with \`npm run dev\`

> **Note:** This is a blockquote example showing important context.

---

Check out the [documentation](https://example.com) for more details.

\`\`\`typescript
const config = { theme: 'dark', port: 34567 };
\`\`\`
`}
        />
      ),
    },
    {
      title: 'Inline Formatting',
      children: (
        <MarkdownBlockDemo content="This is **bold**, *italic*, `inline code`, and a [link](https://example.com)." />
      ),
    },
  ],
  'rich-text': [
    {
      title: 'Getting Started',
      children: (
        <RichTextBlockDemo
          content={`<h1>Welcome to Rich Text Editor</h1>
<p>This is a <strong>rich text editor</strong> with <em>WYSIWYG</em> editing capabilities. You can format text directly in the editor.</p>
<h2>Features</h2>
<ul>
  <li><strong>Bold text</strong> for emphasis</li>
  <li><em>Italic text</em> for subtle notes</li>
  <li><u>Underlined text</u> for highlighting</li>
  <li>Lists and headings</li>
  <li>And more formatting options</li>
</ul>
<h2>Try It Out</h2>
<p>Click the <strong>Edit</strong> button above to start editing. Select text and use the toolbar to apply formatting.</p>
<blockquote>This is a blockquote for important notes or citations.</blockquote>
<p>Enjoy the <strong>rich text</strong> experience! 🚀</p>`}
        />
      ),
    },
    {
      title: 'Formatted Document',
      children: (
        <RichTextBlockDemo
          content={`<h2>Project Overview</h2>
<p>This document provides a <strong>comprehensive overview</strong> of the project structure and <em>key components</em>.</p>
<h3>Architecture</h3>
<ol>
  <li><strong>Frontend</strong> - React/Next.js application</li>
  <li><strong>Backend</strong> - API server and database</li>
  <li><strong>Infrastructure</strong> - Deployment and monitoring</li>
</ol>
<h3>Key Technologies</h3>
<ul>
  <li>TypeScript for <u>type safety</u></li>
  <li>Tailwind CSS for styling</li>
  <li>React for component-based UI</li>
</ul>
<blockquote><strong>Note:</strong> This is a living document and should be updated as the project evolves.</blockquote>`}
        />
      ),
    },
  ],
  maths: [
    {
      title: 'Quadratic Formula',
      children: (
        <div className="p-4 text-center">
          <p className="text-sm text-ink-muted mb-2">Display mode</p>
          <p className="text-lg font-serif text-ink">
            x = (−b ± √(b² − 4ac)) / 2a
          </p>
        </div>
      ),
    },
    {
      title: 'Inline Expression',
      children: (
        <div className="p-2">
          <p className="text-sm text-ink">
            The integral of <span className="font-mono text-amber-600">f(x) = x²</span> from 0 to 1 is{' '}
            <span className="font-mono text-amber-600">1/3</span>.
          </p>
        </div>
      ),
    },
  ],
  input: [
    {
      title: 'Text Input',
      children: (
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              className="w-full px-3 py-2 text-sm border border-border rounded-md bg-canvas-200 text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-muted mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm border border-border rounded-md bg-canvas-200 text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>
      ),
    },
    {
      title: 'Number Input',
      children: (
        <div className="p-4">
          <label className="block text-xs font-medium text-ink-muted mb-1">Quantity</label>
          <input
            type="number"
            defaultValue={1}
            min={0}
            max={100}
            className="w-32 px-3 py-2 text-sm border border-border rounded-md bg-canvas-200 text-ink focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
      ),
    },
  ],
  prompt: [
    {
      title: 'System Prompt',
      children: (
        <div className="p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-xs font-bold text-violet-400">S</span>
            <div>
              <p className="text-xs font-medium text-violet-400 mb-1">System</p>
              <p className="text-sm text-ink">You are a helpful coding assistant. Provide clear, concise answers with code examples where applicable.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'User Prompt',
      children: (
        <div className="p-4">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-400">U</span>
            <div>
              <p className="text-xs font-medium text-sky-400 mb-1">User</p>
              <p className="text-sm text-ink">How do I implement a binary search tree in TypeScript?</p>
            </div>
          </div>
        </div>
      ),
    },
  ],
  code: [
    {
      title: 'React Component',
      children: (
        <div className="p-4">
          <pre className="text-sm text-ink font-mono overflow-x-auto">
{`export default function Greeting({ name }: { name: string }) {
  return <h1>Hello, {name}!</h1>;
}`}
          </pre>
        </div>
      ),
    },
    {
      title: 'API Route',
      children: (
        <div className="p-4">
          <pre className="text-sm text-ink font-mono overflow-x-auto">
{`export async function GET(request: Request) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  return Response.json({ id });
}`}
          </pre>
        </div>
      ),
    },
  ],
  html: [
    {
      title: 'Card Preview',
      children: (
        <div className="p-4">
          <div className="rounded-lg border border-border bg-canvas-200 p-4">
            <h3 className="text-sm font-semibold text-ink mb-1">Sample Card</h3>
            <p className="text-xs text-ink-muted">This is rendered from raw HTML content.</p>
            <button className="mt-3 px-3 py-1.5 text-xs font-medium rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
              Action
            </button>
          </div>
        </div>
      ),
    },
    {
      title: 'Table',
      children: (
        <div className="p-4 overflow-x-auto">
          <table className="w-full text-sm text-left text-ink">
            <thead className="text-xs text-ink-muted uppercase bg-canvas-200">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Role</th>
                <th className="px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-border">
                <td className="px-4 py-2">Alice</td>
                <td className="px-4 py-2">Admin</td>
                <td className="px-4 py-2">Active</td>
              </tr>
              <tr>
                <td className="px-4 py-2">Bob</td>
                <td className="px-4 py-2">Editor</td>
                <td className="px-4 py-2">Inactive</td>
              </tr>
            </tbody>
          </table>
        </div>
      ),
    },
  ],
  file: [
    {
      title: 'Image Attachment',
      children: (
        <div className="p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-pink-500/15">
            <svg className="h-5 w-5 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M3.75 21h16.5A2.25 2.25 0 0022.5 18.75V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">screenshot.png</p>
            <p className="text-xs text-ink-muted">2.4 MB · image/png</p>
          </div>
        </div>
      ),
    },
    {
      title: 'Document Link',
      children: (
        <div className="p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/15">
            <svg className="h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">project-spec.pdf</p>
            <p className="text-xs text-ink-muted">840 KB · application/pdf</p>
          </div>
        </div>
      ),
    },
  ],
  function: [
    {
      title: 'Utility Function',
      children: (
        <div className="p-4">
          <div className="mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Name:</span>
              <code className="text-sm text-emerald-400">debounce</code>
            </span>
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs font-medium text-ink-muted">Params: </span>
              <code className="text-ink">fn: T, delay: number</code>
            </div>
            <div>
              <span className="text-xs font-medium text-ink-muted">Returns: </span>
              <code className="text-ink">(...args: any[]) =&gt; void</code>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'API Handler',
      children: (
        <div className="p-4">
          <div className="mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs font-medium text-ink-muted">Name:</span>
              <code className="text-sm text-emerald-400">handleAuth</code>
            </span>
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-xs font-medium text-ink-muted">Params: </span>
              <code className="text-ink">provider: &quot;google&quot; | &quot;github&quot;</code>
            </div>
            <div>
              <span className="text-xs font-medium text-ink-muted">Returns: </span>
              <code className="text-ink">Promise&lt;AuthResult&gt;</code>
            </div>
          </div>
        </div>
      ),
    },
  ],
  refresh: [
    {
      title: 'Live Metrics',
      children: (
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-ink-muted">Last refreshed</span>
            <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-xl font-bold text-ink">1,284</p>
              <p className="text-xs text-ink-muted">Requests</p>
            </div>
            <div>
              <p className="text-xl font-bold text-ink">42ms</p>
              <p className="text-xs text-ink-muted">Avg Latency</p>
            </div>
            <div>
              <p className="text-xl font-bold text-ink">99.9%</p>
              <p className="text-xs text-ink-muted">Uptime</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: 'Status Monitor',
      children: (
        <div className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-sm text-ink-muted">Refreshing every 30s</span>
          </div>
          <div className="space-y-2">
            {['api.example.com', 'cdn.example.com', 'db.example.com'].map((host) => (
              <div key={host} className="flex items-center justify-between text-sm">
                <span className="text-ink font-mono">{host}</span>
                <span className="text-xs text-emerald-400 font-medium">200 OK</span>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ],
  text: [
    {
      title: 'Getting Started',
      children: (
        <TextBlockDemo
          content={`<h1>Welcome to the Text Editor</h1>
<p>A lightweight WYSIWYG editor with <strong>Obsidian-style folding</strong>. Click the <strong>▾ chevron</strong> on any heading to collapse its section.</p>
<h2>Collapsible Headings</h2>
<p>Each heading has a chevron on the left. Click it to fold everything beneath — including sub-headings of lower levels.</p>
<p>When folded, a <strong>···</strong> badge appears inline. Click it to select all hidden content.</p>
<h2>Features</h2>
<ul><li><strong>Bold</strong>, <em>italic</em>, <u>underline</u> formatting</li>
<li>Nested bullet lists with Tab/Shift+Tab indentation</li>
<li>Obsidian-style heading folding</li></ul>
<h2>Try It Out</h2>
<p>Click a heading's chevron to fold it. Use the toolbar below for formatting.</p>`}
        />
      ),
    },
    {
      title: 'Project Document',
      children: (
        <TextBlockDemo
          content={`<h1>Project Alpha — Q2 Report</h1>
<p>Confidential — internal stakeholders only.</p>
<h2>Executive Summary</h2>
<p>This quarter we delivered the core platform and onboarded our first design partners.</p>
<h2>Engineering</h2>
<h3>Frontend</h3>
<ul><li>Shipped the block editor with rich text support</li>
<li>Implemented collapsible headings with fold/unfold</li>
<li>Added nested list indentation with Tab keys</li></ul>
<h3>Backend</h3>
<ul><li>Migrated to a new database schema</li>
<li>Reduced average API latency by 40%</li></ul>
<h2>Design</h2>
<h3>UX Research</h3>
<p>Conducted 12 user interviews across three cohorts. Key finding: users want faster load times.</p>
<h3>Visual Design</h3>
<p>Updated the component library with new tokens, variants, and dark-mode support.</p>
<h2>Next Steps</h2>
<ol><li>Finalize the onboarding flow</li>
<li>Launch beta to 100 users</li>
<li>Collect and prioritize feedback</li></ol>
<p>Review the full timeline before sprint planning.</p>`}
        />
      ),
    },
  ],
  open: [
    {
      title: 'File Browser',
      children: <OpenBlockDemo />,
    },
  ],
};

// ── Mock data for Open block ──────────────────────────────────

const mockOpenShelfItems: ShelfItem[] = [
  { id: 'shelf-1', name: 'API_Documentation_v3.md', type: 'file', createdAt: new Date(Date.now() - 30 * 60 * 1000), filePath: '/shelf/API_Documentation_v3.md' },
  { id: 'shelf-2', name: 'Data Transformation Script', type: 'function', createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), filePath: '/shelf/transform.js' },
  { id: 'shelf-3', name: 'Research_Paper_Summary.pdf', type: 'file', createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), filePath: '/shelf/research.pdf' },
  { id: 'shelf-4', name: 'Image Analysis Output', type: 'file', createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), filePath: '/shelf/output.png' },
  { id: 'shelf-5', name: 'Backend_Refactor_Plan.txt', type: 'file', createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), filePath: '/shelf/refactor.txt' },
  { id: 'shelf-6', name: 'Database Schema Export', type: 'file', createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000), filePath: '/shelf/schema.sql' },
  { id: 'shelf-7', name: 'Unit Testing Suite', type: 'function', createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), filePath: '/shelf/tests.js' },
  { id: 'shelf-8', name: 'UI_Kit_v2.figma', type: 'file', createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000), filePath: '/shelf/ui-kit.figma' },
  { id: 'shelf-9', name: 'Process_Payment_Function', type: 'function', createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000), filePath: '/shelf/payments.js' },
  { id: 'shelf-10', name: 'Customer_Feedback_Q1.csv', type: 'file', createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), filePath: '/shelf/feedback.csv' },
];

const mockOpenLibraryFolders: LibraryFolder[] = [
  {
    id: 'lib-projects', name: 'Projects', path: '/library/projects',
    items: [
      { id: 'lib-2', name: 'User research Summary', type: 'file', filePath: '/library/projects/research.md' },
      { id: 'lib-2-1', name: 'Project Timeline', type: 'file', filePath: '/library/projects/timeline.pdf' },
    ],
    subfolders: [
      { id: 'lib-archive', name: 'Archive', path: '/library/projects/archive', items: [{ id: 'lib-4', name: 'Legacy API Docs', type: 'file', filePath: '/library/projects/archive/legacy.md' }], subfolders: [] },
      { id: 'lib-design', name: 'Design Assets', path: '/library/projects/design', items: [
        { id: 'lib-d-1', name: 'Logo_Final.svg', type: 'file', filePath: '/library/projects/design/logo.svg' },
        { id: 'lib-d-2', name: 'Brand_Guidelines.pdf', type: 'file', filePath: '/library/projects/design/brand.pdf' },
      ], subfolders: [] },
    ],
  },
  {
    id: 'lib-reference', name: 'Reference', path: '/library/reference',
    items: [
      { id: 'lib-7', name: 'TypeScript Style Guide', type: 'file', filePath: '/library/reference/ts-style.md' },
      { id: 'lib-8', name: 'Architecture Decision Records', type: 'file', filePath: '/library/reference/adr.md' },
      { id: 'lib-9', name: 'API Best Practices', type: 'file', filePath: '/library/reference/api.md' },
      { id: 'lib-10', name: 'Security Protocol', type: 'file', filePath: '/library/reference/security.md' },
    ],
    subfolders: [],
  },
];

const mockOpenRootItems: LibraryItem[] = [
  { id: 'lib-root-1', name: 'README.md', type: 'file', filePath: '/library/README.md' },
  { id: 'lib-root-2', name: 'CONTRIBUTING.md', type: 'file', filePath: '/library/CONTRIBUTING.md' },
  { id: 'lib-root-3', name: 'LICENSE', type: 'file', filePath: '/library/LICENSE' },
];

// ── Open Block Demo Wrapper ───────────────────────────────────

function OpenBlockDemo() {
  const [payload, setPayload] = useState<OpenBlock['payload']>({ searchQuery: '', activeTab: 'shelf' });

  const mockBlock: OpenBlock = {
    id: 'demo-open',
    type: 'open',
    payload,
    state: { locked: false, hidden: false, folded: false },
  };

  return (
    <OpenBlockComponent
      block={mockBlock}
      onUpdate={(p) => setPayload((prev) => ({ ...prev, ...p }))}
      shelfItems={mockOpenShelfItems}
      libraryFolders={mockOpenLibraryFolders}
      libraryRootItems={mockOpenRootItems}
      onShelfItemOpen={(item) => console.log('Open shelf item:', item.name)}
      onLibraryItemOpen={(item) => console.log('Open library item:', item.name)}
    />
  );
}

export default function BlocksPlayground() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [blockStates, setBlockStates] = useState<Record<string, BlockFrameState>>({});
  const [blockTitles, setBlockTitles] = useState<Record<string, string>>({});

  const getBlockState = (key: string) => blockStates[key] ?? {};
  const setBlockState = (key: string) => (state: BlockFrameState) =>
    setBlockStates((prev) => ({ ...prev, [key]: state }));

  const handleTitleChange = (key: string) => (title: string) => {
    setBlockTitles((prev) => ({ ...prev, [key]: title }));
  };

  const demos = selectedType ? PLACEHOLDER_DEMOS[selectedType] : null;
  const activeBlockInfo = BLOCK_TYPES.find((b) => b.type === selectedType);

  return (
    <div className="canvas-workspace">
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            size="icon-md"
            variant="secondary"
            icon={ArrowLeftIcon}
            onClick={() => router.push('/playground')}
            aria-label="Back to playground menu"
          />
          <h1 className="text-4xl font-bold text-ink">Blocks Playground</h1>
        </div>
      </div>

      {/* ── BLOCK TYPES (Table of Contents) ── */}
      <section>
        <h2 className="text-2xl font-bold mb-2 text-ink">BLOCK TYPES</h2>
        <p className="text-sm text-ink-muted mb-6">
          Select a block type below to view its demo. Each block type has its own payload structure and rendering logic.
        </p>
        <BlockTypesList
          blockTypes={BLOCK_TYPES}
          onBlockTypeClick={(type) => setSelectedType(type)}
          activeType={selectedType}
        />
      </section>

      {/* ── Selected Block Demos ── */}
      {activeBlockInfo && demos && (
        <section>
          <h2 className="text-2xl font-bold mb-2 text-ink">
            {activeBlockInfo.label}
          </h2>
          <p className="text-sm text-ink-muted mb-6">
            {activeBlockInfo.description}
          </p>

          <div className="playground-gallery flex flex-col gap-4">
            {/* Regular demos */}
            {demos.map((demo, i) => {
              const key = `${selectedType}-${i}`;
              const resolvedTitle = blockTitles[key] ?? demo.title;
              return (
                <BlockFrame
                  key={key}
                  type={activeBlockInfo.label}
                  title={resolvedTitle}
                  onTitleChange={handleTitleChange(key)}
                  state={getBlockState(key)}
                  onStateChange={setBlockState(key)}
                  onClose={() => console.log(`Close block: ${key}`)}
                  onSave={() => console.log(`Save block: ${key}`)}
                >
                  {demo.children}
                </BlockFrame>
              );
            })}

            {/* Streaming demo — text blocks only */}
            {selectedType === 'text' && (
              <BlockFrame
                type="Text Editor (Streaming)"
                title="Test Streaming"
                state={{ locked: false, hidden: false, folded: false }}
                onStateChange={() => {}}
                onClose={() => console.log('Close streaming block')}
                onSave={() => console.log('Save streaming block')}
              >
                <TextBlockStreamingDemo />
              </BlockFrame>
            )}
          </div>
        </section>
      )}

      {/* ── Default state when nothing selected ── */}
      {!selectedType && (
        <section>
          <p className="text-sm text-ink-muted mt-8">
            Click a block type above to see its demo.
          </p>
        </section>
      )}
    </div>
  );
}
