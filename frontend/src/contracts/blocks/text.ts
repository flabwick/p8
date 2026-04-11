import { BaseBlock } from '../block';

export interface TextPayload {
  content: string;
}

export type TextBlock = BaseBlock<'text', TextPayload>;
