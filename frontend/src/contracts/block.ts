export interface BlockState {
  locked: boolean;
  hidden: boolean;
  folded: boolean;
  height?: number;
}

export interface BaseBlock<T extends string = string, P = any> {
  id: string;
  type: T;
  payload: P;
  state: BlockState;
}

// Import specific block types here as you create them
import { MarkdownBlock } from './blocks/markdown';
import { FileBlock } from './blocks/file';
import { MathsBlock } from './blocks/maths';
import { InputBlock } from './blocks/input';
import { PromptBlock } from './blocks/prompt';
import { CodeBlock } from './blocks/code';
import { HtmlBlock } from './blocks/html';
import { FunctionBlock } from './blocks/function';
import { RefreshBlock } from './blocks/refresh';
import { RichTextBlock } from './blocks/richText';
import { TextBlock } from './blocks/text';
import { OpenBlock } from './blocks/open';

export type Block =
  | MarkdownBlock
  | FileBlock
  | MathsBlock
  | InputBlock
  | PromptBlock
  | CodeBlock
  | HtmlBlock
  | FunctionBlock
  | RefreshBlock
  | RichTextBlock
  | TextBlock
  | OpenBlock;
