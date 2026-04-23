import { Block } from './block';

export interface Card {
  id: string;
  blocks: Block[];
  meta?: Record<string, any>;
}
