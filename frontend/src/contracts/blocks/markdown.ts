import { BaseBlock } from '../block';

export interface MarkdownPayload {
  content: string;
}

export type MarkdownBlock = BaseBlock<'markdown', MarkdownPayload>;
