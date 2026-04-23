import { Block, BlockState } from '@/contracts/block';
import { ComponentType } from 'react';
import {
  MarkdownBlockComponent,
  FileBlockComponent,
  MathsBlockComponent,
  InputBlockComponent,
  PromptBlockComponent,
  CodeBlockComponent,
  HtmlBlockComponent,
  FunctionBlockComponent,
  RefreshBlockComponent,
  TextBlockComponent,
  OpenBlockComponent,
} from './components';
import { RichTextBlockComponent } from './components/rich-text';

type BlockProps<T extends Block['type']> = {
  block: Extract<Block, { type: T }>;
  onUpdate: (payload: Partial<Extract<Block, { type: T }>['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
};

export type BlockConfig<T extends Block['type'] = Block['type']> = {
  Component: ComponentType<BlockProps<T>>;
  defaults: () => Partial<Extract<Block, { type: T }>['payload']>;
};

// Strict mapping: TypeScript errors if a Block type is missing
export const BLOCK_REGISTRY: { [K in Block['type']]: BlockConfig<K> } = {
  markdown: {
    Component: MarkdownBlockComponent,
    defaults: () => ({ content: '' }),
  },
  file: {
    Component: FileBlockComponent,
    defaults: () => ({ url: '', name: '', mimeType: 'application/octet-stream' }),
  },
  maths: {
    Component: MathsBlockComponent,
    defaults: () => ({ expression: '', format: 'display' }),
  },
  input: {
    Component: InputBlockComponent,
    defaults: () => ({ type: 'text' }),
  },
  prompt: {
    Component: PromptBlockComponent,
    defaults: () => ({ content: '' }),
  },
  code: {
    Component: CodeBlockComponent,
    defaults: () => ({ code: '' }),
  },
  html: {
    Component: HtmlBlockComponent,
    defaults: () => ({ content: '' }),
  },
  function: {
    Component: FunctionBlockComponent,
    defaults: () => ({ name: '' }),
  },
  refresh: {
    Component: RefreshBlockComponent,
    defaults: () => ({}),
  },
  text: {
    Component: TextBlockComponent,
    defaults: () => ({ content: '' }),
  },
  'rich-text': {
    Component: RichTextBlockComponent,
    defaults: () => ({ content: '' }),
  },
  open: {
    Component: OpenBlockComponent as any,
    defaults: () => ({ searchQuery: '', activeTab: 'shelf' }),
  },
};
