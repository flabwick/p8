import { BaseBlock } from '../block';

export interface InputPayload {
  placeholder?: string;
  value?: string;
  type: 'text' | 'number' | 'email' | 'password';
  required?: boolean;
}

export type InputBlock = BaseBlock<'input', InputPayload>;
