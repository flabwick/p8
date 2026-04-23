// Playground registry

export interface PlaygroundItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: 1 | 2 | 3;
}

export const playgrounds: PlaygroundItem[] = [
  // ── Tier 1: Atoms ──
  {
    id: 'buttons',
    name: 'Buttons',
    description: 'Variants, sizes, states, and icon combinations',
    icon: '🔘',
    tier: 1,
  },
  {
    id: 'inputs',
    name: 'Inputs',
    description: 'Text fields, states, and dropdown options',
    icon: '📝',
    tier: 1,
  },
  {
    id: 'badges',
    name: 'Badges',
    description: 'Status tags and subtle markers',
    icon: '🏷️',
    tier: 1,
  },
  {
    id: 'dividers',
    name: 'Dividers',
    description: 'Structural lines for visual separation',
    icon: '➖',
    tier: 1,
  },
  {
    id: 'icons',
    name: 'Icons',
    description: 'Sizes, names, and color inheritance',
    icon: '⭐',
    tier: 1,
  },
  {
    id: 'typography',
    name: 'Typography',
    description: 'Literata font, text sizes, weights, and styles',
    icon: '🔤',
    tier: 1,
  },
  {
    id: 'modal-backdrop',
    name: 'Modal Backdrop',
    description: 'Dim overlay + focus trap for critical confirmations',
    icon: '🪟',
    tier: 1,
  },
  {
    id: 'toast',
    name: 'Toast',
    description: 'Non-intrusive feedback banners with auto-dismiss',
    icon: '🔔',
    tier: 1,
  },

  // ── Tier 2: Composites ──
  {
    id: 'blocks',
    name: 'Blocks',
    description: 'BlockFrame, Header, and StateToggle',
    icon: '📦',
    tier: 2,
  },
  {
    id: 'dropdown',
    name: 'Dropdown',
    description: 'Unified selection with keyboard navigation',
    icon: '📂',
    tier: 2,
  },
  {
    id: 'tab-strip',
    name: 'TabStrip',
    description: 'Inline content switcher with moving indicator',
    icon: '🗂️',
    tier: 2,
  },

  // ── Tier 3: Containers ──
  {
    id: 'card',
    name: 'Card',
    description: 'Container with header, footer, and block slots',
    icon: '🃏',
    tier: 3,
  },
  {
    id: 'canvas',
    name: 'Canvas',
    description: 'Visual workspace for multiple cards',
    icon: '🖼️',
    tier: 3,
  },
  {
    id: 'sidebar',
    name: 'Sidebar',
    description: 'Shelf, Library, and Roles file management',
    icon: '📚',
    tier: 3,
  },
  {
    id: 'app-container',
    name: 'AppContainer',
    description: 'Full-screen shell with header, sidebar, and main panel',
    icon: '🖥️',
    tier: 3,
  },
];

export function getPlayground(id: string): PlaygroundItem | undefined {
  return playgrounds.find((p) => p.id === id);
}

export const tier1Playgrounds = playgrounds.filter((p) => p.tier === 1);
export const tier2Playgrounds = playgrounds.filter((p) => p.tier === 2);
export const tier3Playgrounds = playgrounds.filter((p) => p.tier === 3);
