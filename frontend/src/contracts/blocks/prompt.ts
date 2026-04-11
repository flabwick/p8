import { BaseBlock } from '../block';

export interface PromptPayload {
  content: string;
  role?: 'system' | 'user' | 'assistant';
  temperature?: number;
}

export type PromptBlock = BaseBlock<'prompt', PromptPayload>;
