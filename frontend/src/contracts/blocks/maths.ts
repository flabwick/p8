import { BaseBlock } from '../block';

export interface MathsPayload {
  expression: string;
  result?: string;
  format: 'inline' | 'display';
}

export type MathsBlock = BaseBlock<'maths', MathsPayload>;
