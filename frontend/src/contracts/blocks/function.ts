import { BaseBlock } from '../block';

export interface FunctionPayload {
  name: string;
  parameters?: Record<string, unknown>;
  returnType?: string;
}

export type FunctionBlock = BaseBlock<'function', FunctionPayload>;
