import { BaseBlock } from '../block';

export interface RichTextPayload {
  content: string;
}

export type RichTextBlock = BaseBlock<'rich-text', RichTextPayload>;
