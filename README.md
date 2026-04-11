# Papyrus AI Canvas

## Structure
- `/frontend` — Next.js App (React, Tailwind v4, Zustand)
- `/backend` — (Reserved)

## Quick Start
```bash
cd frontend && npm install && npm run dev
```
Dev server: `http://localhost:34567`

## Architecture

### Contracts (`src/contracts/`)
Type-only interfaces that define the domain model. No runtime code lives here.

| File | Purpose |
|------|---------|
| `block.ts` | `BlockState`, `BaseBlock<T, P>`, and the `Block` union type |
| `blocks/markdown.ts` | `MarkdownBlock` — rich text content |
| `blocks/file.ts` | `FileBlock` — file attachment with url/name/mimeType |
| `card.ts` | `Card` — container of blocks |
| `canvas.ts` | `Canvas` — top-level document with cards |

**Adding a new block type:**
1. Define payload in `src/contracts/blocks/<type>.ts`
2. Add to `Block` union in `src/contracts/block.ts`
3. TypeScript will error on `BLOCK_REGISTRY` until you add an entry
4. Create the React component, import it into the registry

### Block System (`src/features/blocks/`)
| File | Purpose |
|------|---------|
| `registry.ts` | Strict type-safe registry. `BLOCK_REGISTRY` enforces 1:1 mapping between every `Block['type']` and its component + defaults |
| `renderer.tsx` | Agnostic `BlockRenderer` that dispatches to the correct component via the registry |

### Styling (`src/styles/`)
4-file system. Components consume Tailwind classes only — zero direct CSS var references in JSX.

| File | Purpose |
|------|---------|
| `tokens.css` | CSS custom properties (`--color-*`, `--shadow-*`, `--spacing-*`, etc.). Swap values here to retheme globally |
| `base.css` | Entry point. Imports tokens, Tailwind, components, layouts. HTML/body resets |
| `components.css` | `@layer components` — multi-state patterns (buttons, cards, press effects, block states) |
| `layouts.css` | `@layer components` — page-level structure (app grid, sidebar, canvas workspace) |

**Rule:** If a style needs `&:hover`/`&:active`/pseudo-elements or repeats across 3+ components → `components.css`. Otherwise → Tailwind classes in JSX.

### Tech Stack
- **Next.js 16** (App Router)
- **Tailwind v4** (CSS-driven config via `@import 'tailwindcss'`)
- **Zustand** (state management — reserved)
- **TypeScript strict**