import { BaseBlock } from '../block';

export interface HtmlPayload {
  content: string;
  preview?: boolean;
}

export type HtmlBlock = BaseBlock<'html', HtmlPayload>;
