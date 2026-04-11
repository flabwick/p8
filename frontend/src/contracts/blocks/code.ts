import { BaseBlock } from '../block';

export interface CodePayload {
  code: string;
  language?: string;
  showLineNumbers?: boolean;
}

export type CodeBlock = BaseBlock<'code', CodePayload>;
