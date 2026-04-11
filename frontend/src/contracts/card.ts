import { Block } from './block';

export interface Card {
  id: string;
  title?: string;
  blocks: Block[];
  meta?: Record<string, any>;
}
